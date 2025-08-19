import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateRootFiles(config: ProjectConfig): Promise<void> {
  const { projectPath, projectName, frontends, includeBilling, packageManager } = config;

  // Root package.json
  const rootPackageJson = {
    name: projectName,
    version: '1.0.0',
    private: true,
    scripts: {
      build: 'turbo run build',
      dev: 'turbo run dev',
      'dev:web': frontends.includes('web') ? 'turbo run dev --filter=web' : undefined,
      'dev:mobile': frontends.includes('mobile') ? 'turbo run dev --filter=mobile' : undefined,
      'dev:api': 'turbo run dev --filter=api',
      lint: 'turbo run lint',
      'lint:fix': 'turbo run lint:fix',
      'type-check': 'turbo run type-check',
      test: 'turbo run test',
      clean: 'turbo run clean',
      'db:setup': 'turbo run db:setup --filter=api',
      'db:seed': 'turbo run db:seed --filter=api',
      'db:migrate': 'turbo run db:migrate --filter=api',
      'db:studio': 'turbo run db:studio --filter=api',
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      turbo: '^1.10.16',
    },
    packageManager: packageManager === 'pnpm' ? 'pnpm@8.0.0' : undefined,
  };

  // Remove undefined values
  Object.keys(rootPackageJson.scripts).forEach(key => {
    if ((rootPackageJson.scripts as any)[key] === undefined) {
      delete (rootPackageJson.scripts as any)[key];
    }
  });

  await fs.writeJSON(path.join(projectPath, 'package.json'), rootPackageJson, { spaces: 2 });

  // pnpm-workspace.yaml or package.json workspaces
  if (packageManager === 'pnpm') {
    const pnpmWorkspace = `packages:
  - 'apps/*'
  - 'packages/*'
`;
    await fs.writeFile(path.join(projectPath, 'pnpm-workspace.yaml'), pnpmWorkspace);
  } else {
    // Update package.json for npm workspaces
    const packageJson = await fs.readJSON(path.join(projectPath, 'package.json'));
    packageJson.workspaces = ['apps/*', 'packages/*'];
    await fs.writeJSON(path.join(projectPath, 'package.json'), packageJson, { spaces: 2 });
  }

  // turbo.json
  const turboConfig = {
    $schema: 'https://turbo.build/schema.json',
    pipeline: {
      build: {
        dependsOn: ['^build'],
        outputs: ['dist/**', '.next/**', '!.next/cache/**'],
      },
      dev: {
        cache: false,
        persistent: true,
      },
      lint: {},
      'lint:fix': {},
      'type-check': {},
      test: {},
      clean: {
        cache: false,
      },
      'db:setup': {
        cache: false,
      },
      'db:seed': {
        cache: false,
      },
      'db:migrate': {
        cache: false,
      },
      'db:studio': {
        cache: false,
        persistent: true,
      },
    },
  };

  await fs.writeJSON(path.join(projectPath, 'turbo.json'), turboConfig, { spaces: 2 });

  // .gitignore
  const gitignore = `# Dependencies
node_modules/
.pnpm-store/

# Production builds
dist/
build/
.next/

# Environment variables
.env
.env.local
.env.production.local
.env.development.local

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

# Runtime data
pids/
*.pid
*.seed
*.pid.lock

# Coverage directory used by tools like istanbul
coverage/
*.lcov

# Dependency directories
node_modules/
jspm_packages/

# Optional npm cache directory
.npm

# Optional eslint cache
.eslintcache

# Microbundle cache
.rpt2_cache/
.rts2_cache_cjs/
.rts2_cache_es/
.rts2_cache_umd/

# Optional REPL history
.node_repl_history

# Output of 'npm pack'
*.tgz

# Yarn Integrity file
.yarn-integrity

# dotenv environment variables file
.env

# parcel-bundler cache (https://parceljs.org/)
.cache
.parcel-cache

# Next.js build output
.next

# Nuxt.js build / generate output
.nuxt
dist/

# Gatsby files
.cache/
public/

# Storybook build outputs
.out
.storybook-out

# Temporary folders
tmp/
temp/

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

# Expo
.expo/
dist/

# Database
*.db
*.sqlite

# Turbo
.turbo/
`;

  await fs.writeFile(path.join(projectPath, '.gitignore'), gitignore);

  // .env.example
  const envExample = `# Database
DATABASE_URL="postgresql://user:password@localhost:5432/database"

# Authentication
CLERK_SECRET_KEY="sk_..."
CLERK_PUBLISHABLE_KEY="pk_..."

# API Configuration
NODE_ENV="development"
PORT="8000"

# Frontend URLs
NEXT_PUBLIC_API_URL="http://localhost:8000"
VITE_API_URL="http://localhost:8000"
EXPO_PUBLIC_API_URL="http://localhost:8000"

${includeBilling ? `# Billing (Stripe)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Frontend Stripe Keys
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
VITE_STRIPE_PUBLISHABLE_KEY="pk_test_..."
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
` : ''}`;

  await fs.writeFile(path.join(projectPath, '.env.example'), envExample);

  // README.md
  const readme = `# ${projectName}

A rapid development monorepo built with TypeScript, React, React Native, and Fastify.

## Quick Start

\`\`\`bash
# Install dependencies
${packageManager} install

# Set up environment variables
cp .env.example .env
# Edit .env with your actual values

# Set up database
${packageManager} run db:setup

# Start development servers
${packageManager} run dev
\`\`\`

## Project Structure

- \`apps/api/\` - Fastify backend API
${frontends.includes('web') ? '- `apps/web/` - React web application\n' : ''}${frontends.includes('mobile') ? '- `apps/mobile/` - React Native mobile app\n' : ''}- \`packages/shared-types/\` - Shared TypeScript types
- \`packages/ui/\` - Shared UI components
- \`packages/utils/\` - Shared utilities
- \`packages/config/\` - Shared configurations

## Available Scripts

- \`${packageManager} run dev\` - Start all apps in development mode
- \`${packageManager} run build\` - Build all apps for production
- \`${packageManager} run lint\` - Lint all packages
- \`${packageManager} run type-check\` - Check types across all packages
- \`${packageManager} run test\` - Run tests across all packages

## Database

This project uses PostgreSQL with Prisma ORM.

\`\`\`bash
# Set up database and run migrations
${packageManager} run db:setup

# Seed database with initial data
${packageManager} run db:seed

# Open Prisma Studio
${packageManager} run db:studio
\`\`\`

${includeBilling ? `## Billing

This project includes Stripe integration for billing and subscriptions.

### Setup

1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe dashboard
3. Update your \`.env\` file with the Stripe keys
4. Configure webhook endpoints in your Stripe dashboard

### Webhook URL

- Development: \`http://localhost:8000/api/billing/webhook\`
- Production: \`https://your-domain.com/api/billing/webhook\`

` : ''}## Deployment

### API (Railway)

1. Connect your GitHub repository to Railway
2. Set environment variables in Railway dashboard
3. Deploy automatically on push to main

### Web App (Vercel)

1. Connect your GitHub repository to Vercel
2. Set build command: \`turbo run build --filter=web\`
3. Set environment variables in Vercel dashboard

${frontends.includes('mobile') ? `### Mobile App (Expo)

1. Install Expo CLI: \`npm install -g @expo/cli\`
2. Build for app stores: \`cd apps/mobile && eas build\`
3. Submit to app stores: \`eas submit\`

` : ''}## Development

This project uses:

- **TypeScript** for type safety
- **Turborepo** for monorepo management
- **pnpm** for package management
- **ESLint** and **Prettier** for code formatting
- **Zod** for runtime validation
- **Prisma** for database management

## Claude Context Files

This project includes Claude context files in \`.claude_context/\` to enhance AI-assisted development. These files help Claude understand your project structure and conventions.
`;

  await fs.writeFile(path.join(projectPath, 'README.md'), readme);
}