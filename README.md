# Tripush CLI

Official CLI tool for [Tripush](https://tripush.com) - Multi-tenant Travel Website Hosting Platform.

## Installation

```bash
npm install -g tripush
```

## Quick Start

### 1. Configure API Key

First, get your API key from [Tripush Dashboard](https://tripush.com/api-keys), then configure the CLI:

```bash
tripush config --api-key YOUR_API_KEY
```

### 2. Deploy Your Travel Website

Deploy a travel website from a local directory:

```bash
tripush deploy ./my-trip-website
```

The CLI will guide you through:
- Choosing a site name
- Selecting a subdomain
- Picking a domain

### 3. List Your Sites

View all your hosted sites:

```bash
tripush list
```

### 4. Delete a Site

Remove a site:

```bash
tripush delete SITE_ID
```

## Commands

### `tripush config`

Configure your API key.

**Options:**
- `-k, --api-key <apiKey>` - Your API key

**Example:**
```bash
tripush config --api-key abc123...
```

### `tripush deploy <directory>`

Deploy a travel website.

**Arguments:**
- `directory` - Path to your website directory

**Options:**
- `-n, --name <name>` - Site name
- `-s, --subdomain <subdomain>` - Subdomain
- `-d, --domain <domain>` - Domain ID

**Example:**
```bash
# Interactive mode
tripush deploy ./my-trip

# With options
tripush deploy ./my-trip --name "My Trip" --subdomain mytrip --domain 1
```

### `tripush list`

List all your hosted sites.

**Example:**
```bash
tripush list
```

### `tripush delete <siteId>`

Delete a site.

**Arguments:**
- `siteId` - Site ID to delete

**Example:**
```bash
tripush delete 123
```

## Environment Variables

- `TRIP_API_URL` - API endpoint (default: `https://api.tripush.com`)

**Example:**
```bash
export TRIP_API_URL=http://localhost:13000
tripush deploy ./my-trip
```

## Features

- ✅ **Easy Deployment** - Deploy travel websites with a single command
- ✅ **Interactive Setup** - Guided prompts for site configuration
- ✅ **Subdomain Validation** - Automatic validation of subdomain availability
- ✅ **Progress Feedback** - Beautiful progress indicators during deployment
- ✅ **Secure Storage** - API keys stored securely in local config
- ✅ **Multi-domain Support** - Choose from available domains

## Requirements

- Node.js >= 14.0.0
- npm or yarn

## Development

### Clone Repository

```bash
git clone https://github.com/dustink66/tripush.git
cd tripush/cli
```

### Install Dependencies

```bash
npm install
```

### Link for Local Development

```bash
npm link
```

Now you can use `tripush` command locally.

### Test

```bash
# Set local API URL
export TRIP_API_URL=http://localhost:13000

# Configure API key
tripush config --api-key YOUR_LOCAL_API_KEY

# Deploy test site
tripush deploy ./test-site
```

## Directory Structure

Your travel website directory should contain:

```
my-trip-website/
├── index.html          # Home page
├── prepare.html        # Preparation page
├── budget.html         # Budget page
├── notes.html          # Notes page
├── styles.css          # Styles
├── app.js              # JavaScript
└── assets/             # Images and other assets
    ├── photos/
    └── icons/
```

## API Key Permissions

Your API key needs the following permissions:
- Create sites
- List sites
- Delete sites
- Access domain list

Get your API key from: https://tripush.com/api-keys

## Troubleshooting

### Invalid API Key

```bash
# Verify your API key
tripush config --api-key YOUR_API_KEY
```

### Subdomain Already Taken

Choose a different subdomain during deployment.

### Deployment Failed

Check:
1. Directory exists and contains valid files
2. API key is valid
3. Network connection is stable
4. API server is running

## Support

- **Documentation**: https://tripush.com/docs
- **Issues**: https://github.com/dustink66/tripush/issues
- **Email**: support@tripush.com

## License

MIT © Tripush Team

## Links

- [Tripush Platform](https://tripush.com)
- [Documentation](https://tripush.com/docs)
- [GitHub Repository](https://github.com/dustink66/tripush)
- [npm Package](https://www.npmjs.com/package/tripush)
