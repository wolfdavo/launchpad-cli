# 🚀 LaunchPad CLI

A powerful CLI tool for scaffolding rapid development monorepo projects with TypeScript, React, React Native, and Fastify.

## Features

- 🚀 **Fast Setup**: Generate complete monorepo in seconds
- 📱 **Multi-Platform**: Support for web (React) and mobile (React Native) apps
- 🔒 **Type Safety**: Shared TypeScript types across all platforms
- 💳 **Billing Ready**: Optional Stripe integration
- 🤖 **AI-Enhanced**: Pre-configured Claude context files
- 📦 **Monorepo**: pnpm workspaces with Turborepo

## Installation

```bash
npm install -g launchpad-cli
```

Or run directly with npx:

```bash
npx launchpad-cli my-project
```

## Usage

### Interactive Mode
```bash
launchpad my-awesome-project
```

### CLI Flags
```bash
launchpad my-project --web --mobile --billing --npm
```

Available flags:
- `--web` - Include React web app
- `--mobile` - Include React Native mobile app  
- `--billing` - Include Stripe billing integration
- `--npm` - Use npm instead of pnpm
- `--yes` - Skip prompts and use defaults

## Generated Stack

### Backend (`apps/api/`)
- **Runtime**: Node.js 20+
- **Framework**: Fastify (TypeScript-first)
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: Clerk authentication
- **Payments**: Stripe (optional)
- **Deploy**: Railway

### Web Frontend (`apps/web/`)
- **Build**: Vite + React 18
- **Styling**: Tailwind CSS
- **State**: Zustand
- **Data**: TanStack Query
- **Forms**: React Hook Form + Zod
- **Deploy**: Vercel

### Mobile Frontend (`apps/mobile/`)  
- **Platform**: Expo + React Native
- **Navigation**: Expo Router
- **Styling**: NativeWind (Tailwind for RN)
- **State**: Zustand
- **Data**: TanStack Query
- **Deploy**: EAS

### Shared Packages
- **Types**: Shared TypeScript types + Zod schemas
- **UI**: Reusable React components
- **Utils**: Common utility functions
- **Config**: Shared tool configurations

## Project Structure

```
my-project/
├── apps/
│   ├── api/                 # Fastify backend
│   ├── web/                 # React web app
│   └── mobile/              # React Native app
├── packages/
│   ├── shared-types/        # TypeScript types
│   ├── ui/                  # UI components
│   ├── utils/               # Utilities  
│   └── config/              # Configurations
├── .claude_context/         # AI context files
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

## Development Workflow

```bash
# Install dependencies
pnpm install

# Start all apps
pnpm dev

# Start individual apps
pnpm dev:web     # Web app on :3000
pnpm dev:mobile  # Mobile app (Expo)
pnpm dev:api     # API on :8000

# Build for production
pnpm build

# Type check all packages
pnpm type-check

# Lint and format
pnpm lint
pnpm lint:fix
```

## Database Setup

```bash
# Create database and run migrations
pnpm db:setup

# Seed with sample data
pnpm db:seed

# Open Prisma Studio
pnpm db:studio
```

## Deployment

- **API**: Railway (free PostgreSQL + Node.js)
- **Web**: Vercel (free static hosting)
- **Mobile**: Expo Application Services

## Environment Variables

Copy `.env.example` files and configure:

```bash
# API
DATABASE_URL="postgresql://..."
CLERK_SECRET_KEY="sk_..."
STRIPE_SECRET_KEY="sk_..." # if billing enabled

# Web  
VITE_API_URL="http://localhost:8000"
VITE_CLERK_PUBLISHABLE_KEY="pk_..."

# Mobile
EXPO_PUBLIC_API_URL="http://localhost:8000"  
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
```

## Claude Context Files

The generated project includes Claude context files in `.claude_context/` that provide:

- Project architecture overview
- Technology stack details
- Code patterns and conventions
- API documentation
- Database schema
- Deployment guides

These files help Claude provide more accurate assistance when working on your project.

## License

MIT