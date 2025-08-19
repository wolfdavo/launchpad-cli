import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateApiApp(config: ProjectConfig): Promise<void> {
  const { projectPath, projectName, includeBilling, packageManager } = config;
  const apiPath = path.join(projectPath, 'apps', 'api');

  // package.json
  const packageJson = {
    name: 'api',
    version: '1.0.0',
    private: true,
    scripts: {
      build: 'tsc',
      dev: 'tsx watch src/index.ts',
      start: 'node dist/index.js',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts,.tsx',
      'lint:fix': 'eslint src --ext .ts,.tsx --fix',
      clean: 'rm -rf dist',
      'db:setup': 'prisma generate && prisma db push',
      'db:seed': 'tsx prisma/seed.ts',
      'db:migrate': 'prisma migrate dev',
      'db:studio': 'prisma studio',
      'db:reset': 'prisma migrate reset',
    },
    dependencies: {
      '@fastify/cors': '^8.4.0',
      '@fastify/env': '^4.2.0',
      '@fastify/helmet': '^11.1.1',
      '@fastify/sensible': '^5.5.0',
      '@clerk/fastify': '^0.5.0',
      '@prisma/client': '^5.6.0',
      '@repo/shared-types': 'workspace:*',
      fastify: '^4.24.3',
      zod: '^3.22.4',
      ...(includeBilling && {
        stripe: '^14.5.0',
      }),
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      '@types/node': '^20.8.0',
      prisma: '^5.6.0',
      tsx: '^4.1.1',
      typescript: '^5.2.2',
    },
  };

  await fs.writeJSON(path.join(apiPath, 'package.json'), packageJson, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      outDir: './dist',
      rootDir: './src',
    },
    include: ['src/**/*', 'prisma/**/*'],
    exclude: ['node_modules', 'dist'],
  };

  await fs.writeJSON(path.join(apiPath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // .env.example
  const envExample = `DATABASE_URL="postgresql://user:password@localhost:5432/${projectName}"
CLERK_SECRET_KEY="sk_..."
NODE_ENV="development"
PORT="8000"
${includeBilling ? `
# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
` : ''}`;

  await fs.writeFile(path.join(apiPath, '.env.example'), envExample);

  // Prisma schema
  const prismaSchema = `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  name      String?
  clerkId   String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

${includeBilling ? `  // Billing fields
  stripeCustomerId String?
  subscriptions    Subscription[]
` : ''}
  @@map("users")
}

${includeBilling ? `
model Plan {
  id          String @id @default(cuid())
  name        String
  description String?
  price       Int    // in cents
  currency    String @default("usd")
  interval    String // "month" or "year"
  features    Json?
  stripePriceId String @unique
  
  subscriptions Subscription[]
  
  @@map("plans")
}

model Subscription {
  id                   String  @id @default(cuid())
  userId               String
  planId               String
  stripeSubscriptionId String  @unique
  status               String  // active, canceled, past_due, incomplete
  currentPeriodStart   DateTime
  currentPeriodEnd     DateTime
  cancelAtPeriodEnd    Boolean @default(false)
  
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  plan Plan @relation(fields: [planId], references: [id])
  
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  @@map("subscriptions")
}
` : ''}`;

  await fs.writeFile(path.join(apiPath, 'prisma', 'schema.prisma'), prismaSchema);

  // Main server file
  const serverCode = `import Fastify from 'fastify';
import { clerkPlugin } from '@clerk/fastify';
import { userRoutes } from './routes/users';
${includeBilling ? "import { billingRoutes } from './routes/billing';" : ''}

const fastify = Fastify({
  logger: true,
});

// Register plugins
await fastify.register(import('@fastify/helmet'));
await fastify.register(import('@fastify/cors'), {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] 
    : true,
});
await fastify.register(import('@fastify/sensible'));
await fastify.register(import('@fastify/env'), {
  schema: {
    type: 'object',
    required: ['DATABASE_URL', 'CLERK_SECRET_KEY'],
    properties: {
      DATABASE_URL: { type: 'string' },
      CLERK_SECRET_KEY: { type: 'string' },
      NODE_ENV: { type: 'string', default: 'development' },
      PORT: { type: 'string', default: '8000' },
      ${includeBilling ? `STRIPE_SECRET_KEY: { type: 'string' },
      STRIPE_WEBHOOK_SECRET: { type: 'string' },` : ''}
    },
  },
});

// Clerk authentication
await fastify.register(clerkPlugin);

// Health check
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// Register routes
await fastify.register(userRoutes, { prefix: '/api/users' });
${includeBilling ? "await fastify.register(billingRoutes, { prefix: '/api/billing' });" : ''}

// Start server
const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '8000');
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(\`🚀 Server listening on http://localhost:\${port}\`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
`;

  await fs.writeFile(path.join(apiPath, 'src', 'index.ts'), serverCode);

  // User routes
  const userRoutes = `import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { CreateUserSchema, UpdateUserSchema } from '@repo/shared-types';

export async function userRoutes(fastify: FastifyInstance) {
  // Get current user
  fastify.get('/me', {
    preHandler: fastify.authenticate,
  }, async (request) => {
    const { userId } = request.auth;
    
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user) {
      throw fastify.httpErrors.notFound('User not found');
    }

    return user;
  });

  // Create user
  fastify.post('/', {
    schema: {
      body: CreateUserSchema,
    },
  }, async (request) => {
    const userData = request.body;
    
    const user = await prisma.user.create({
      data: userData,
    });

    return user;
  });

  // Update user
  fastify.put('/me', {
    preHandler: fastify.authenticate,
    schema: {
      body: UpdateUserSchema,
    },
  }, async (request) => {
    const { userId } = request.auth;
    const updateData = request.body;
    
    const user = await prisma.user.update({
      where: { clerkId: userId },
      data: updateData,
    });

    return user;
  });
}
`;

  await fs.writeFile(path.join(apiPath, 'src', 'routes', 'users.ts'), userRoutes);

  // Prisma client
  const prismaClient = `import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
`;

  await fs.writeFile(path.join(apiPath, 'src', 'lib', 'prisma.ts'), prismaClient);

  // Seed file
  const seedFile = `import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  ${includeBilling ? `// Create default plans
  const basicPlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_basic' },
    update: {},
    create: {
      name: 'Basic',
      description: 'Perfect for getting started',
      price: 999, // $9.99
      currency: 'usd',
      interval: 'month',
      stripePriceId: 'price_basic',
      features: ['Feature 1', 'Feature 2', 'Feature 3'],
    },
  });

  const proPlan = await prisma.plan.upsert({
    where: { stripePriceId: 'price_pro' },
    update: {},
    create: {
      name: 'Pro',
      description: 'For growing businesses',
      price: 1999, // $19.99
      currency: 'usd',
      interval: 'month',
      stripePriceId: 'price_pro',
      features: ['Everything in Basic', 'Feature 4', 'Feature 5', 'Priority support'],
    },
  });

  console.log({ basicPlan, proPlan });` : `// Add your seed data here
  console.log('No seed data to create');`}

  console.log('✅ Database seeded successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
`;

  await fs.writeFile(path.join(apiPath, 'prisma', 'seed.ts'), seedFile);

  // Generate billing routes if needed
  if (includeBilling) {
    const billingRoutes = `import { FastifyInstance } from 'fastify';
import Stripe from 'stripe';
import { prisma } from '../lib/prisma';
import { CreateCheckoutSessionSchema } from '@repo/shared-types';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

export async function billingRoutes(fastify: FastifyInstance) {
  // Get current subscription
  fastify.get('/subscription', {
    preHandler: fastify.authenticate,
  }, async (request) => {
    const { userId } = request.auth;
    
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
      include: {
        subscriptions: {
          where: { status: 'active' },
          include: { plan: true },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    return user?.subscriptions[0] || null;
  });

  // Create checkout session
  fastify.post('/checkout', {
    preHandler: fastify.authenticate,
    schema: {
      body: CreateCheckoutSessionSchema,
    },
  }, async (request) => {
    const { userId } = request.auth;
    const { planId, successUrl, cancelUrl } = request.body;
    
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user) {
      throw fastify.httpErrors.notFound('User not found');
    }

    const plan = await prisma.plan.findUnique({
      where: { id: planId },
    });

    if (!plan) {
      throw fastify.httpErrors.notFound('Plan not found');
    }

    // Get or create Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id },
      });
      customerId = customer.id;
      
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ['card'],
      line_items: [
        {
          price: plan.stripePriceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: user.id,
        planId: plan.id,
      },
    });

    return { sessionId: session.id, url: session.url };
  });

  // Customer portal
  fastify.post('/portal', {
    preHandler: fastify.authenticate,
  }, async (request) => {
    const { userId } = request.auth;
    
    const user = await prisma.user.findUnique({
      where: { clerkId: userId },
    });

    if (!user?.stripeCustomerId) {
      throw fastify.httpErrors.badRequest('No billing account found');
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: \`\${process.env.FRONTEND_URL}/account\`,
    });

    return { url: session.url };
  });

  // Stripe webhook
  fastify.post('/webhook', {
    config: { rawBody: true },
  }, async (request, reply) => {
    const sig = request.headers['stripe-signature'] as string;
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(request.rawBody!, sig, webhookSecret);
    } catch (err) {
      fastify.log.error(\`Webhook signature verification failed: \${err}\`);
      return reply.code(400).send('Webhook signature verification failed');
    }

    // Handle the event
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        
        if (session.mode === 'subscription') {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );
          
          await prisma.subscription.create({
            data: {
              userId: session.metadata!.userId,
              planId: session.metadata!.planId,
              stripeSubscriptionId: subscription.id,
              status: subscription.status,
              currentPeriodStart: new Date(subscription.current_period_start * 1000),
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            },
          });
        }
        break;
      }
      
      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        
        if (invoice.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            invoice.subscription as string
          );
          
          await prisma.subscription.updateMany({
            where: { stripeSubscriptionId: subscription.id },
            data: {
              status: subscription.status,
              currentPeriodStart: new Date(subscription.current_period_start * 1000),
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            },
          });
        }
        break;
      }
      
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        
        await prisma.subscription.updateMany({
          where: { stripeSubscriptionId: subscription.id },
          data: {
            status: subscription.status,
            currentPeriodStart: new Date(subscription.current_period_start * 1000),
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
          },
        });
        break;
      }
      
      default:
        fastify.log.warn(\`Unhandled event type: \${event.type}\`);
    }

    return reply.code(200).send('Webhook handled');
  });
}
`;

    await fs.writeFile(path.join(apiPath, 'src', 'routes', 'billing.ts'), billingRoutes);
  }
}