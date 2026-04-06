#!/usr/bin/env node

const { program } = require('commander');
const inquirer = require('inquirer');
const chalk = require('chalk');
const ora = require('ora');
const fs = require('fs-extra');
const path = require('path');
const archiver = require('archiver');
const FormData = require('form-data');
const axios = require('axios');
const Configstore = require('configstore');

const config = new Configstore('tripush');
const API_URL = process.env.TRIPUSH_API_URL || 'https://api.tripush.com';

program
  .version('1.0.0')
  .description('Tripush CLI - Deploy travel websites to Tripush Platform');

program
  .command('config')
  .description('Configure API key')
  .option('-k, --api-key <apiKey>', 'API key')
  .action(async (options) => {
    try {
      let apiKey = options.apiKey;
      
      if (!apiKey) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'apiKey',
            message: 'Enter your API key:',
            validate: (input) => input.length === 64 || 'API key should be 64 characters'
          }
        ]);
        apiKey = answers.apiKey;
      }
      
      config.set('apiKey', apiKey);
      console.log(chalk.green('✓ API key configured successfully!'));
      
      const spinner = ora('Verifying API key...').start();
      
      try {
        const response = await axios.get(`${API_URL}/api/sites`, {
          headers: {
            'Authorization': `ApiKey ${apiKey}`
          }
        });
        
        spinner.succeed('API key verified successfully!');
        console.log(chalk.green(`Welcome! You have ${response.data.sites.length} sites.`));
      } catch (error) {
        spinner.fail('Invalid API key');
        config.delete('apiKey');
        process.exit(1);
      }
    } catch (error) {
      console.error(chalk.red('Configuration failed:', error.message));
    }
  });

program
  .command('deploy <directory>')
  .description('Deploy a travel website')
  .option('-n, --name <name>', 'Site name')
  .option('-s, --subdomain <subdomain>', 'Subdomain')
  .option('-d, --domain <domain>', 'Domain ID')
  .action(async (directory, options) => {
    try {
      const apiKey = config.get('apiKey');
      if (!apiKey) {
        console.log(chalk.red('Please configure API key first: tripush config --api-key YOUR_API_KEY'));
        console.log(chalk.gray('Get your API key from: https://tripush.com/api-keys'));
        return;
      }

      const dirPath = path.resolve(directory);
      if (!await fs.pathExists(dirPath)) {
        console.log(chalk.red('Directory does not exist'));
        return;
      }

      let { name, subdomain, domain } = options;

      const spinner = ora('Loading available domains...').start();
      let domains = [];
      
      try {
        const domainsRes = await axios.get(`${API_URL}/api/domains`);
        domains = domainsRes.data.domains;
        spinner.stop();
      } catch (error) {
        spinner.fail('Failed to load domains');
        return;
      }

      if (!name || !subdomain || !domain) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'name',
            message: 'Site name:',
            default: path.basename(dirPath),
            when: !options.name
          },
          {
            type: 'input',
            name: 'subdomain',
            message: 'Subdomain:',
            when: !options.subdomain,
            validate: async (input) => {
              if (!/^[a-z0-9-]+$/.test(input)) {
                return 'Subdomain can only contain lowercase letters, numbers, and hyphens';
              }
              
              try {
                const response = await axios.get(`${API_URL}/api/validation/validate-subdomain/${input}`);
                return response.data.valid || response.data.error;
              } catch (error) {
                return true;
              }
            }
          },
          {
            type: 'list',
            name: 'domain',
            message: 'Select domain:',
            choices: domains.map(d => ({ name: d.domain, value: d.id })),
            when: !options.domain
          }
        ]);
        name = name || answers.name;
        subdomain = subdomain || answers.subdomain;
        domain = domain || answers.domain;
      }

      const deploySpinner = ora('Creating deployment package...').start();

      const zipPath = path.join('/tmp', `tripush-${Date.now()}.zip`);
      await createZip(dirPath, zipPath);

      deploySpinner.text = 'Uploading...';

      const form = new FormData();
      form.append('name', name);
      form.append('subdomain', subdomain);
      form.append('domainId', domain);
      form.append('site', fs.createReadStream(zipPath));

      const response = await axios.post(`${API_URL}/api/sites`, form, {
        headers: {
          ...form.getHeaders(),
          'Authorization': `ApiKey ${apiKey}`
        }
      });

      await fs.unlink(zipPath);

      const selectedDomain = domains.find(d => d.id === parseInt(domain));
      
      deploySpinner.succeed('Deployment successful!');
      console.log(chalk.green(`\n✓ Your site is live at: https://${subdomain}.${selectedDomain.domain}`));
      
      if (response.data.site.defaultPassword) {
        console.log(chalk.yellow(`\nAccess password: ${response.data.site.defaultPassword}`));
        console.log(chalk.gray('Please save this password securely!'));
      }
    } catch (error) {
      console.error(chalk.red('Deployment failed:', error.response?.data?.error || error.message));
    }
  });

program
  .command('list')
  .alias('ls')
  .description('List your hosted sites')
  .action(async () => {
    try {
      const apiKey = config.get('apiKey');
      if (!apiKey) {
        console.log(chalk.red('Please configure API key first: tripush config --api-key YOUR_API_KEY'));
        return;
      }

      const spinner = ora('Fetching sites...').start();
      
      const response = await axios.get(`${API_URL}/api/sites`, {
        headers: {
          'Authorization': `ApiKey ${apiKey}`
        }
      });

      spinner.stop();

      if (response.data.sites.length === 0) {
        console.log(chalk.yellow('No sites found'));
        return;
      }

      console.log(chalk.bold('\nYour sites:'));
      response.data.sites.forEach((site, index) => {
        console.log(chalk.cyan(`\n${index + 1}. ${site.name}`));
        console.log(`   URL: https://${site.subdomain}.${site.domain}`);
        console.log(`   Status: ${site.status}`);
        console.log(`   Visibility: ${site.is_public ? 'Public' : 'Private'}`);
      });
    } catch (error) {
      console.error(chalk.red('Failed to fetch sites:', error.response?.data?.error || error.message));
    }
  });

program
  .command('delete <siteId>')
  .alias('rm')
  .description('Delete a site')
  .action(async (siteId) => {
    try {
      const apiKey = config.get('apiKey');
      if (!apiKey) {
        console.log(chalk.red('Please configure API key first: tripush config --api-key YOUR_API_KEY'));
        return;
      }

      const answers = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirm',
          message: 'Are you sure you want to delete this site?',
          default: false
        }
      ]);

      if (!answers.confirm) {
        console.log(chalk.yellow('Cancelled'));
        return;
      }

      const spinner = ora('Deleting site...').start();
      
      await axios.delete(`${API_URL}/api/sites/${siteId}`, {
        headers: {
          'Authorization': `ApiKey ${apiKey}`
        }
      });

      spinner.succeed('Site deleted successfully');
    } catch (error) {
      console.error(chalk.red('Failed to delete site:', error.response?.data?.error || error.message));
    }
  });

program
  .command('update <siteId> <directory>')
  .description('Update an existing site')
  .action(async (siteId, directory) => {
    try {
      const apiKey = config.get('apiKey');
      if (!apiKey) {
        console.log(chalk.red('Please configure API key first: tripush config --api-key YOUR_API_KEY'));
        return;
      }

      const dirPath = path.resolve(directory);
      if (!await fs.pathExists(dirPath)) {
        console.log(chalk.red('Directory does not exist'));
        return;
      }

      const spinner = ora('Creating deployment package...').start();

      const zipPath = path.join('/tmp', `tripush-${Date.now()}.zip`);
      await createZip(dirPath, zipPath);

      spinner.text = 'Uploading...';

      const form = new FormData();
      form.append('site', fs.createReadStream(zipPath));

      await axios.put(`${API_URL}/api/sites/${siteId}`, form, {
        headers: {
          ...form.getHeaders(),
          'Authorization': `ApiKey ${apiKey}`
        }
      });

      await fs.unlink(zipPath);

      spinner.succeed('Site updated successfully!');
    } catch (error) {
      console.error(chalk.red('Update failed:', error.response?.data?.error || error.message));
    }
  });

async function createZip(sourceDir, outputPath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => resolve());
    archive.on('error', (err) => reject(err));

    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

program.parse();
