import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateClaudeContext(config: ProjectConfig): Promise<void> {
  const { projectPath, projectName, frontends, includeBilling, packageManager } = config;
  const contextPath = path.join(projectPath, '.claude_context');

  await fs.ensureDir(contextPath);

  // 00-project-overview.md
  const projectOverview = `# ${projectName} - Project Overview

## Architecture
This is a ${projectName} monorepo built with the rapid development template.

- **Monorepo Management**: pnpm workspaces with Turborepo orchestration
- **Language**: TypeScript-first across all applications
- **Package Manager**: ${packageManager}
- **Apps**: API backend${frontends.includes('web') ? ', React web app' : ''}${frontends.includes('mobile') ? ', React Native mobile app' : ''}
- **Shared Packages**: Types, UI components, utilities, and configurations

## Key Patterns
- All types defined in \`packages/shared-types\` and shared across platforms
- Zod schemas for runtime validation and type inference
- Consistent error handling and API contracts
- Clerk authentication across all platforms
${includeBilling ? '- Stripe billing integration with webhooks and customer portal' : ''}

## Development Workflow
- Use \`${packageManager}\` for package management
- Use Turborepo for build orchestration and caching
- Shared UI components in \`packages/ui\`
- Shared utilities in \`packages/utils\`
- Consistent linting and formatting across all packages

## Important Conventions
- Never duplicate types - always import from \`@repo/shared-types\`
- Use Zod schemas for both validation and type inference
- Follow existing patterns for new features
- Maintain consistency between web and mobile implementations
`;

  await fs.writeFile(path.join(contextPath, '00-project-overview.md'), projectOverview);

  // 01-tech-stack.md
  const techStack = `# Technology Stack

## Core Technologies
- **Package Manager**: ${packageManager} (${packageManager === 'pnpm' ? 'optimized for monorepos' : 'standard npm workspaces'})
- **Build Orchestration**: Turborepo for optimized builds and caching
- **Language**: TypeScript with strict mode enabled
- **Linting**: ESLint + Prettier + TypeScript ESLint

## Backend Stack (\`apps/api/\`)
- **Runtime**: Node.js 20+
- **Framework**: Fastify (TypeScript-first, high performance)
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Clerk (social logins, user management)
- **Validation**: Zod for request/response validation
${includeBilling ? '- **Payments**: Stripe with webhooks for subscription management' : ''}
- **Deployment**: Railway (free tier with easy scaling)

${frontends.includes('web') ? `## Web Frontend (\`apps/web/\`)
- **Build Tool**: Vite (fast HMR, excellent TypeScript support)
- **Framework**: React 18 + TypeScript
- **Styling**: Tailwind CSS (utility-first, rapid development)
- **State Management**: Zustand (simple, TypeScript-friendly)
- **Data Fetching**: TanStack Query (caching, background updates)
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod validation
- **Deployment**: Vercel (free for personal projects)
` : ''}

${frontends.includes('mobile') ? `## Mobile Frontend (\`apps/mobile/\`)
- **Platform**: Expo (managed workflow, easy deployment)
- **Framework**: React Native + TypeScript
- **Navigation**: Expo Router (file-based, type-safe)
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **State Management**: Zustand (consistent with web)
- **Data Fetching**: TanStack Query (same as web)
- **Forms**: React Hook Form + Zod validation
- **Deployment**: Expo Application Services (EAS)
` : ''}

## Shared Packages
- **\`packages/shared-types\`**: All TypeScript types and Zod schemas
- **\`packages/ui\`**: Shared React components (used by web app)
- **\`packages/utils\`**: Shared utility functions and helpers
- **\`packages/config\`**: Shared configurations (ESLint, TypeScript, etc.)

## Development Tools
- **Hot Reload**: All development servers support fast refresh
- **Type Checking**: Real-time TypeScript checking across all packages
- **Code Quality**: Automated linting and formatting
- **Testing**: Ready for your preferred testing framework
`;

  await fs.writeFile(path.join(contextPath, '01-tech-stack.md'), techStack);

  // 02-monorepo-structure.md
  const monorepoStructure = `# Monorepo Structure

## Directory Layout
\`\`\`
${projectName}/
├── apps/
│   ├── api/                 # Fastify backend API
${frontends.includes('web') ? '│   ├── web/                 # React web application\n' : ''}${frontends.includes('mobile') ? '│   └── mobile/              # React Native mobile app\n' : ''}├── packages/
│   ├── shared-types/        # TypeScript types and Zod schemas
│   ├── ui/                  # Shared React components
│   ├── utils/               # Shared utility functions
│   └── config/              # Shared configurations
├── .claude_context/         # Claude AI context files
├── package.json             # Root workspace configuration
├── ${packageManager === 'pnpm' ? 'pnpm-workspace.yaml' : 'package.json (workspaces)'}
├── turbo.json              # Turborepo configuration
└── README.md
\`\`\`

## Workspace Management
- **Root**: Manages dependencies and scripts for all packages
- **Apps**: Individual applications with their own dependencies
- **Packages**: Shared code consumed by apps

## Dependency Strategy
- Shared dependencies are hoisted to the root when possible
- App-specific dependencies remain in their respective packages
- All packages can reference other packages using \`workspace:*\`

## Build Strategy
- Turborepo manages build dependencies and caching
- Packages build in correct order based on dependencies
- Individual apps can be built/run in isolation
- Shared packages are built before dependent apps

## Development Workflow
\`\`\`bash
# Install all dependencies
${packageManager} install

# Start all apps in development
${packageManager} run dev

# Work on specific app
${packageManager} run dev:api    # or dev:web, dev:mobile

# Build everything
${packageManager} run build

# Type check all packages
${packageManager} run type-check
\`\`\`
`;

  await fs.writeFile(path.join(contextPath, '02-monorepo-structure.md'), monorepoStructure);

  // 03-shared-types.md
  const sharedTypes = `# Shared Types System

## Philosophy
All types are defined once in \`packages/shared-types\` and imported everywhere else. This ensures:
- Type consistency across frontend and backend
- Single source of truth for data structures
- Runtime validation with the same schemas

## Organization
\`\`\`
packages/shared-types/src/
├── api/              # API request/response types
│   ├── auth.ts       # Authentication types
│   ├── user.ts       # User-related types
${includeBilling ? '│   ├── billing.ts    # Billing and subscription types\n' : ''}│   └── index.ts      # Re-exports
├── database/         # Database types (from Prisma)
├── validation/       # Zod schemas for validation
├── common/           # Common utility types
└── index.ts          # Main exports
\`\`\`

## Key Patterns

### 1. Schema-First Approach
Always define Zod schema first, then infer TypeScript type:

\`\`\`typescript
// Define schema
export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  createdAt: z.date(),
});

// Infer type
export type User = z.infer<typeof UserSchema>;
\`\`\`

### 2. Request/Response Types
API endpoints use consistent request/response patterns:

\`\`\`typescript
export const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
});

export type CreateUserRequest = z.infer<typeof CreateUserSchema>;
\`\`\`

### 3. Import Pattern
\`\`\`typescript
// In any app (API, web, mobile)
import { User, CreateUserRequest, CreateUserSchema } from '@repo/shared-types';

// Use for validation
const result = CreateUserSchema.parse(requestBody);

// Use for typing
const handleUser = (user: User) => { ... };
\`\`\`

### 4. Database Integration
Prisma types are re-exported for consistency:

\`\`\`typescript
// packages/shared-types/src/database/index.ts
export * from '@prisma/client';
export type { Prisma } from '@prisma/client';
\`\`\`

## Validation Strategy
- Use Zod schemas for runtime validation in API routes
- Same schemas validate forms on frontend
- Consistent error messages across platforms
- Type-safe validation with proper error handling

${includeBilling ? `## Billing Types
When billing is enabled, comprehensive Stripe integration types:

\`\`\`typescript
export const PlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  price: z.number(), // in cents
  interval: z.enum(['month', 'year']),
  // ... other fields
});

export const CreateCheckoutSessionSchema = z.object({
  planId: z.string(),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});
\`\`\`
` : ''}`;

  await fs.writeFile(path.join(contextPath, '03-shared-types.md'), sharedTypes);

  // 04-api-conventions.md
  const apiConventions = `# API Conventions

## Framework: Fastify
Using Fastify for high-performance, TypeScript-first API development.

## Route Structure
\`\`\`typescript
// Standard route pattern
app.post<{ Body: CreateUserRequest }>('/users', {
  schema: {
    body: CreateUserSchema, // Zod schema for validation
  },
  preHandler: app.authenticate, // Auth middleware when needed
}, async (request, reply) => {
  const userData = request.body; // Automatically typed
  // Implementation...
});
\`\`\`

## Authentication
- Using Clerk for authentication
- \`app.authenticate\` preHandler for protected routes
- Access user info via \`request.auth.userId\`

\`\`\`typescript
fastify.get('/protected', {
  preHandler: fastify.authenticate,
}, async (request) => {
  const { userId } = request.auth;
  // userId is available and typed
});
\`\`\`

## Error Handling
Consistent error response format using Fastify's built-in error handling:

\`\`\`typescript
// Use Fastify's http errors
throw fastify.httpErrors.notFound('User not found');
throw fastify.httpErrors.badRequest('Invalid input');
throw fastify.httpErrors.unauthorized('Not authorized');

// Validation errors are handled automatically by Zod schemas
\`\`\`

## Database Patterns
Using Prisma for type-safe database operations:

\`\`\`typescript
import { prisma } from '../lib/prisma';

// Create
const user = await prisma.user.create({
  data: userData,
});

// Find with relations
const userWithSubscription = await prisma.user.findUnique({
  where: { clerkId: userId },
  include: { subscriptions: true },
});
\`\`\`

## Response Patterns
\`\`\`typescript
// Success responses
return { user }; // Fastify auto-serializes

// Error responses (handled by Fastify)
throw fastify.httpErrors.badRequest('Validation failed');
\`\`\`

${includeBilling ? `## Billing Routes
Stripe integration follows consistent patterns:

\`\`\`typescript
// Checkout session
app.post('/billing/checkout', {
  preHandler: app.authenticate,
  schema: { body: CreateCheckoutSessionSchema },
}, async (request) => {
  // Handle Stripe checkout
});

// Webhook handling
app.post('/billing/webhook', {
  config: { rawBody: true }, // For Stripe signature verification
}, async (request, reply) => {
  // Process Stripe webhooks
});
\`\`\`
` : ''}

## File Organization
\`\`\`
apps/api/src/
├── index.ts          # Main server setup
├── routes/           # Route handlers
│   ├── users.ts      # User CRUD operations
${includeBilling ? '│   ├── billing.ts    # Billing/subscription routes\n' : ''}│   └── auth.ts       # Authentication routes
├── lib/              # Utilities
│   ├── prisma.ts     # Database client
│   └── stripe.ts     # Stripe client (if billing enabled)
└── plugins/          # Fastify plugins
\`\`\`
`;

  await fs.writeFile(path.join(contextPath, '04-api-conventions.md'), apiConventions);

  // 05-frontend-patterns.md
  const frontendPatterns = `# Frontend Patterns

${frontends.includes('web') ? `## Web App (React + Vite)

### Component Structure
\`\`\`typescript
// Standard component pattern
interface ComponentProps {
  // Props with proper typing
}

export function Component({ prop1, prop2 }: ComponentProps) {
  // Implementation
  return <div>...</div>;
}
\`\`\`

### State Management (Zustand)
\`\`\`typescript
import { create } from 'zustand';

interface AppState {
  user: User | null;
  setUser: (user: User | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
}));
\`\`\`

### Data Fetching (TanStack Query)
\`\`\`typescript
// API hooks pattern
export function useCurrentUser() {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: async (): Promise<User> => {
      // Fetch implementation
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: UpdateUserRequest): Promise<User> => {
      // Update implementation
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
}
\`\`\`

### Forms (React Hook Form + Zod)
\`\`\`typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CreateUserSchema } from '@repo/shared-types';

export function UserForm() {
  const form = useForm({
    resolver: zodResolver(CreateUserSchema),
  });

  const onSubmit = (data: CreateUserRequest) => {
    // Data is automatically typed and validated
  };

  return <form onSubmit={form.handleSubmit(onSubmit)}>...</form>;
}
\`\`\`
` : ''}

${frontends.includes('mobile') ? `## Mobile App (React Native + Expo)

### Screen Structure (Expo Router)
\`\`\`typescript
// app/(tabs)/index.tsx - Tab screen
export default function HomeScreen() {
  return (
    <View className="flex-1 bg-white">
      {/* NativeWind classes work here */}
    </View>
  );
}

// app/auth/sign-in.tsx - Auth screen
export default function SignInScreen() {
  return <SignIn />; // Clerk component
}
\`\`\`

### Navigation Patterns
\`\`\`typescript
import { router } from 'expo-router';

// Programmatic navigation
router.push('/dashboard');
router.replace('/auth/sign-in');

// Link navigation
<Link href="/profile" asChild>
  <TouchableOpacity>
    <Text>Go to Profile</Text>
  </TouchableOpacity>
</Link>
\`\`\`

### Styling (NativeWind)
\`\`\`typescript
// Tailwind classes work directly
<View className="flex-1 justify-center items-center bg-gray-50">
  <Text className="text-2xl font-bold text-gray-900">
    Welcome
  </Text>
</View>
\`\`\`
` : ''}

## Shared Patterns

### Authentication (Clerk)
\`\`\`typescript
import { useAuth, useUser } from '@clerk/clerk-${frontends.includes('web') ? 'react' : 'expo'}';

export function ProtectedComponent() {
  const { isSignedIn } = useAuth();
  const { user } = useUser();

  if (!isSignedIn) {
    return <SignInRequired />;
  }

  return <div>Welcome, {user?.firstName}</div>;
}
\`\`\`

### API Integration
\`\`\`typescript
// Consistent API calls across platforms
const response = await fetch(\`\${API_URL}/api/users/me\`, {
  headers: {
    'Authorization': \`Bearer \${await getToken()}\`,
    'Content-Type': 'application/json',
  },
});
\`\`\`

### Error Handling
\`\`\`typescript
// Consistent error boundaries and handling
try {
  const result = await apiCall();
  // Handle success
} catch (error) {
  // Handle error consistently
  console.error('API Error:', error);
}
\`\`\`

## UI Component Usage
\`\`\`typescript
import { Button, Card, Input } from '@repo/ui';

// Shared components from packages/ui
<Card>
  <Input label="Email" error={errors.email} />
  <Button variant="primary" size="lg">
    Submit
  </Button>
</Card>
\`\`\`
`;

  await fs.writeFile(path.join(contextPath, '05-frontend-patterns.md'), frontendPatterns);

  // 06-database-schema.md
  const databaseSchema = `# Database Schema

## Overview
Using PostgreSQL with Prisma ORM for type-safe database operations.

## Schema File Location
\`apps/api/prisma/schema.prisma\`

## Core Models

### User Model
\`\`\`prisma
model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  clerkId   String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
${includeBilling ? `
  // Billing relations
  stripeCustomerId String?
  subscriptions    Subscription[]
` : ''}
  @@map("users")
}
\`\`\`

${includeBilling ? `### Billing Models (when enabled)

\`\`\`prisma
model Plan {
  id            String @id @default(cuid())
  name          String
  description   String?
  price         Int    // in cents
  currency      String @default("usd")
  interval      String // "month" or "year"
  features      Json?
  stripePriceId String @unique
  
  subscriptions Subscription[]
  
  @@map("plans")
}

model Subscription {
  id                   String  @id @default(cuid())
  userId               String
  planId               String
  stripeSubscriptionId String  @unique
  status               String  // active, canceled, past_due, etc.
  currentPeriodStart   DateTime
  currentPeriodEnd     DateTime
  cancelAtPeriodEnd    Boolean @default(false)
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan Plan @relation(fields: [planId], references: [id])
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("subscriptions")
}
\`\`\`
` : ''}

## Database Operations

### Common Patterns
\`\`\`typescript
// Find user by Clerk ID
const user = await prisma.user.findUnique({
  where: { clerkId: userId },
});

// Create user
const newUser = await prisma.user.create({
  data: {
    email: userData.email,
    name: userData.name,
    clerkId: userData.clerkId,
  },
});

// Update user
const updatedUser = await prisma.user.update({
  where: { clerkId: userId },
  data: updateData,
});
\`\`\`

${includeBilling ? `### Billing Operations
\`\`\`typescript
// Find active subscription
const subscription = await prisma.subscription.findFirst({
  where: { 
    userId: user.id,
    status: 'active',
  },
  include: { plan: true },
});

// Create subscription after Stripe checkout
const newSubscription = await prisma.subscription.create({
  data: {
    userId: user.id,
    planId: plan.id,
    stripeSubscriptionId: stripeSubscription.id,
    status: stripeSubscription.status,
    currentPeriodStart: new Date(stripeSubscription.current_period_start * 1000),
    currentPeriodEnd: new Date(stripeSubscription.current_period_end * 1000),
  },
});
\`\`\`
` : ''}

## Migrations
\`\`\`bash
# Generate Prisma client
${packageManager} run db:setup

# Create and apply migration
${packageManager} run db:migrate

# Reset database (development)
${packageManager} run db:reset

# Seed database
${packageManager} run db:seed

# Open Prisma Studio
${packageManager} run db:studio
\`\`\`

## Environment Variables
\`\`\`env
DATABASE_URL="postgresql://user:password@localhost:5432/${projectName}"
\`\`\`

## Type Generation
Prisma automatically generates TypeScript types that are re-exported in \`packages/shared-types\`:

\`\`\`typescript
// Generated types available everywhere
import { User, Subscription, Plan } from '@repo/shared-types';
\`\`\`
`;

  await fs.writeFile(path.join(contextPath, '06-database-schema.md'), databaseSchema);

  // 07-deployment.md
  const deployment = `# Deployment Guide

## Environment Setup

### Development
\`\`\`bash
# Copy environment templates
cp apps/api/.env.example apps/api/.env
${frontends.includes('web') ? 'cp apps/web/.env.example apps/web/.env\n' : ''}${frontends.includes('mobile') ? 'cp apps/mobile/.env.example apps/mobile/.env\n' : ''}
# Edit with your actual values
\`\`\`

### Required Environment Variables

#### API (\`apps/api/.env\`)
\`\`\`env
DATABASE_URL="postgresql://..."
CLERK_SECRET_KEY="sk_..."
NODE_ENV="production"
${includeBilling ? `
# Stripe (if billing enabled)
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
` : ''}
\`\`\`

${frontends.includes('web') ? `#### Web (\`apps/web/.env\`)
\`\`\`env
VITE_API_URL="https://your-api.railway.app"
VITE_CLERK_PUBLISHABLE_KEY="pk_..."
${includeBilling ? 'VITE_STRIPE_PUBLISHABLE_KEY="pk_live_..."\n' : ''}
\`\`\`
` : ''}

${frontends.includes('mobile') ? `#### Mobile (\`apps/mobile/.env\`)
\`\`\`env
EXPO_PUBLIC_API_URL="https://your-api.railway.app"
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
${includeBilling ? 'EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."\n' : ''}
\`\`\`
` : ''}

## Backend Deployment (Railway)

### Setup
1. Connect GitHub repository to Railway
2. Create new project from repository
3. Railway auto-detects the API app
4. Add PostgreSQL database service

### Configuration
\`\`\`bash
# Build command (Railway auto-detects)
cd apps/api && npm run build

# Start command
cd apps/api && npm start
\`\`\`

### Environment Variables
Set in Railway dashboard:
- \`DATABASE_URL\` (automatically provided)
- \`CLERK_SECRET_KEY\`
- \`NODE_ENV=production\`
${includeBilling ? '- `STRIPE_SECRET_KEY`\n- `STRIPE_WEBHOOK_SECRET`' : ''}

${frontends.includes('web') ? `## Web App Deployment (Vercel)

### Setup
1. Connect GitHub repository to Vercel
2. Set framework preset to "Vite"
3. Set build command: \`turbo run build --filter=web\`
4. Set output directory: \`apps/web/dist\`

### Environment Variables
Set in Vercel dashboard:
- \`VITE_API_URL\`
- \`VITE_CLERK_PUBLISHABLE_KEY\`
${includeBilling ? '- `VITE_STRIPE_PUBLISHABLE_KEY`' : ''}

### Build Settings
\`\`\`json
{
  "buildCommand": "turbo run build --filter=web",
  "outputDirectory": "apps/web/dist",
  "installCommand": "${packageManager} install"
}
\`\`\`
` : ''}

${frontends.includes('mobile') ? `## Mobile App Deployment (Expo)

### Setup
1. Install EAS CLI: \`npm install -g @expo/cli eas-cli\`
2. Login: \`eas login\`
3. Configure project: \`eas build:configure\`

### Build Process
\`\`\`bash
# Development build
eas build --profile development

# Production build
eas build --profile production

# Submit to app stores
eas submit --platform ios
eas submit --platform android
\`\`\`

### Environment Variables
Set in \`eas.json\` or via EAS secrets:
\`\`\`bash
eas secret:create --scope project --name EXPO_PUBLIC_API_URL --value "https://your-api.railway.app"
\`\`\`
` : ''}

${includeBilling ? `## Stripe Configuration

### Webhook Setup
1. Add webhook endpoint in Stripe dashboard
2. URL: \`https://your-api.railway.app/api/billing/webhook\`
3. Events to listen for:
   - \`checkout.session.completed\`
   - \`invoice.payment_succeeded\`
   - \`customer.subscription.updated\`
   - \`customer.subscription.deleted\`

### Test vs Production
- Use test keys for development/staging
- Switch to live keys for production
- Update webhook endpoints accordingly
` : ''}

## Database Migration
\`\`\`bash
# After deployment, run migrations
${packageManager} run db:migrate

# Seed production data
${packageManager} run db:seed
\`\`\`

## Health Checks
- API: \`GET /health\`
- Database: Check Railway dashboard
- Apps: Monitor deployment status

## Monitoring
- Railway: Built-in metrics and logs
- Vercel: Analytics and performance monitoring
- Expo: Crash reporting and analytics
${includeBilling ? '- Stripe: Payment monitoring and webhooks' : ''}
`;

  await fs.writeFile(path.join(contextPath, '07-deployment.md'), deployment);

  // 08-billing-integration.md (if billing is enabled)
  if (includeBilling) {
    const billingIntegration = `# Billing Integration (Stripe)

## Overview
Complete Stripe integration for subscription billing across web and mobile platforms.

## Architecture

### Backend (API)
- **Customer Management**: Automatic Stripe customer creation
- **Subscription Handling**: Webhooks for subscription lifecycle
- **Checkout Sessions**: Stripe Checkout integration
- **Customer Portal**: Self-service billing management

### Frontend Integration
- **Pricing Pages**: Plan comparison and selection
- **Checkout Flow**: Redirect to Stripe Checkout
- **Account Management**: Customer portal access
- **Subscription Status**: Real-time subscription display

## Database Schema
\`\`\`sql
-- Plans table
CREATE TABLE plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL, -- in cents
  currency TEXT DEFAULT 'usd',
  interval TEXT CHECK (interval IN ('month', 'year')),
  features JSONB,
  stripe_price_id TEXT UNIQUE NOT NULL
);

-- Subscriptions table  
CREATE TABLE subscriptions (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  plan_id TEXT REFERENCES plans(id),
  stripe_subscription_id TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL,
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

## API Endpoints

### Subscription Management
\`\`\`typescript
// Get current subscription
GET /api/billing/subscription
// Response: Subscription with plan details

// Create checkout session
POST /api/billing/checkout
// Body: { planId, successUrl, cancelUrl }
// Response: { sessionId, url }

// Customer portal access
POST /api/billing/portal
// Response: { url }

// Stripe webhooks
POST /api/billing/webhook
// Handles subscription lifecycle events
\`\`\`

## Webhook Events
Handle these Stripe events:

### \`checkout.session.completed\`
- Create subscription record
- Link to user account
- Send confirmation email

### \`invoice.payment_succeeded\`
- Update subscription status
- Extend service period
- Handle renewals

### \`customer.subscription.updated\`
- Update plan changes
- Handle upgrades/downgrades
- Process cancellations

### \`customer.subscription.deleted\`
- Mark subscription as canceled
- Handle end-of-service

## Frontend Implementation

### Web App (React)
\`\`\`typescript
import { loadStripe } from '@stripe/stripe-js';

const stripe = await loadStripe(process.env.VITE_STRIPE_PUBLISHABLE_KEY);

// Checkout flow
const handleSubscribe = async (planId: string) => {
  const response = await fetch('/api/billing/checkout', {
    method: 'POST',
    headers: {
      'Authorization': \`Bearer \${await getToken()}\`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      planId,
      successUrl: window.location.origin + '/dashboard?success=true',
      cancelUrl: window.location.origin + '/pricing?canceled=true',
    }),
  });

  const { sessionId } = await response.json();
  await stripe.redirectToCheckout({ sessionId });
};
\`\`\`

### Mobile App (React Native)
\`\`\`typescript
import { useStripe } from '@stripe/stripe-react-native';

const { presentPaymentSheet } = useStripe();

// Mobile checkout (requires additional setup)
const handleSubscribe = async (planId: string) => {
  // Implement mobile-specific Stripe integration
  // May require Payment Intents instead of Checkout Sessions
};
\`\`\`

## Plan Configuration
\`\`\`typescript
// Seed plans in database
const plans = [
  {
    name: 'Basic',
    description: 'Perfect for getting started',
    price: 999, // $9.99 in cents
    interval: 'month',
    stripePriceId: 'price_1234567890', // From Stripe dashboard
    features: ['Feature 1', 'Feature 2', 'Feature 3'],
  },
  {
    name: 'Pro',
    description: 'For growing businesses',
    price: 1999, // $19.99 in cents
    interval: 'month',
    stripePriceId: 'price_0987654321',
    features: ['Everything in Basic', 'Feature 4', 'Feature 5'],
  },
];
\`\`\`

## Testing
\`\`\`bash
# Use Stripe test mode
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."

# Test card numbers
# Success: 4242424242424242
# Decline: 4000000000000002
\`\`\`

## Security
- Webhook signature verification
- Secure API key management
- PCI compliance (handled by Stripe)
- Customer data protection

## Monitoring
- Webhook delivery status
- Payment success/failure rates
- Subscription churn metrics
- Revenue tracking
`;

    await fs.writeFile(path.join(contextPath, '08-billing-integration.md'), billingIntegration);
  }

  // Create .gitkeep to ensure directory is tracked
  await fs.writeFile(path.join(contextPath, '.gitkeep'), '');
}