# 🚀 Getting Started with LaunchPad CLI

## Quick Start

1. **Install LaunchPad CLI**
   ```bash
   ./install.sh
   ```
   
2. **Create Your First Project**
   ```bash
   launchpad my-awesome-project
   ```

3. **Follow the Interactive Prompts**
   - Choose frontends (web, mobile, or both)
   - Enable billing support (optional)
   - Select package manager (pnpm recommended)

4. **Start Development**
   ```bash
   cd my-awesome-project
   pnpm install
   pnpm dev
   ```

## What You Get

### 🏗️ **Complete Monorepo Structure**
- **API Backend**: Fastify + TypeScript + Prisma + PostgreSQL
- **Web Frontend**: React + Vite + Tailwind + TanStack Query
- **Mobile App**: React Native + Expo + NativeWind (optional)
- **Shared Packages**: Types, UI components, utilities

### 🔧 **Development Tools**
- **Type Safety**: Shared TypeScript types across all platforms
- **Fast Builds**: Turborepo orchestration with caching
- **Code Quality**: ESLint, Prettier, pre-configured
- **Hot Reload**: Fast refresh across all apps

### 💳 **Billing Ready** (Optional)
- **Stripe Integration**: Complete subscription billing
- **Webhooks**: Automatic subscription management
- **Customer Portal**: Self-service billing management
- **Type-Safe**: Billing types shared across platforms

### 🤖 **AI-Enhanced Development**
- **Claude Context Files**: 8 comprehensive documentation files
- **Better Assistance**: Claude understands your project structure
- **Code Patterns**: Documented conventions and best practices

### 🚀 **Deployment Ready**
- **Free Hosting**: Railway (API), Vercel (web), EAS (mobile)
- **Environment Configs**: Pre-configured for all platforms
- **CI/CD Ready**: GitHub integration setup

## Example Commands

```bash
# Interactive mode (recommended for first time)
launchpad my-project

# Web app only with billing
launchpad ecommerce-site --web --billing

# Full-stack with web and mobile
launchpad social-app --web --mobile --billing

# Use npm instead of pnpm
launchpad simple-app --web --npm

# Skip all prompts (use defaults)
launchpad quick-project --yes
```

## Project Structure

```
my-project/
├── apps/
│   ├── api/                 # Fastify backend
│   ├── web/                 # React web app
│   └── mobile/              # React Native app
├── packages/
│   ├── shared-types/        # Shared TypeScript types
│   ├── ui/                  # Reusable components
│   ├── utils/               # Utility functions
│   └── config/              # Tool configurations
├── .claude_context/         # AI assistance files
└── README.md               # Project documentation
```

## Next Steps

1. **Read the Generated README**: Each project includes comprehensive setup instructions
2. **Check Claude Context**: Browse `.claude_context/` for detailed documentation
3. **Configure Environment**: Copy `.env.example` files and add your keys
4. **Set Up Services**: Create accounts for Clerk, Stripe (if billing), Railway, Vercel

## Support

- **Documentation**: Check `launchpad-template.md` for complete architecture details
- **Issues**: Report problems or feature requests
- **Examples**: Generated projects include working examples

Happy coding! 🎉