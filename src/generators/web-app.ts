import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateWebApp(config: ProjectConfig): Promise<void> {
  const { projectPath, includeBilling } = config;
  const webPath = path.join(projectPath, 'apps', 'web');

  // package.json
  const packageJson = {
    name: 'web',
    version: '1.0.0',
    private: true,
    scripts: {
      build: 'vite build',
      dev: 'vite',
      preview: 'vite preview',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts,.tsx',
      'lint:fix': 'eslint src --ext .ts,.tsx --fix',
      clean: 'rm -rf dist',
    },
    dependencies: {
      '@clerk/clerk-react': '^4.27.1',
      '@hookform/resolvers': '^3.3.2',
      '@repo/shared-types': 'workspace:*',
      '@repo/ui': 'workspace:*',
      '@tanstack/react-query': '^5.8.4',
      react: '^18.2.0',
      'react-dom': '^18.2.0',
      'react-hook-form': '^7.47.0',
      'react-router-dom': '^6.18.0',
      zustand: '^4.4.7',
      zod: '^3.22.4',
      ...(includeBilling && {
        '@stripe/stripe-js': '^2.1.11',
      }),
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      '@types/react': '^18.2.37',
      '@types/react-dom': '^18.2.15',
      '@vitejs/plugin-react': '^4.1.1',
      autoprefixer: '^10.4.16',
      postcss: '^8.4.31',
      tailwindcss: '^3.3.5',
      typescript: '^5.2.2',
      vite: '^4.5.0',
    },
  };

  await fs.writeJSON(path.join(webPath, 'package.json'), packageJson, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      target: 'ES2020',
      useDefineForClassFields: true,
      lib: ['ES2020', 'DOM', 'DOM.Iterable'],
      module: 'ESNext',
      skipLibCheck: true,
      moduleResolution: 'bundler',
      allowImportingTsExtensions: true,
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      jsx: 'react-jsx',
      strict: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      noFallthroughCasesInSwitch: true,
    },
    include: ['src'],
    references: [{ path: './tsconfig.node.json' }],
  };

  await fs.writeJSON(path.join(webPath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // tsconfig.node.json
  const tsConfigNode = {
    compilerOptions: {
      composite: true,
      skipLibCheck: true,
      module: 'ESNext',
      moduleResolution: 'bundler',
      allowSyntheticDefaultImports: true,
    },
    include: ['vite.config.ts'],
  };

  await fs.writeJSON(path.join(webPath, 'tsconfig.node.json'), tsConfigNode, { spaces: 2 });

  // vite.config.ts
  const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
});
`;

  await fs.writeFile(path.join(webPath, 'vite.config.ts'), viteConfig);

  // tailwind.config.js
  const tailwindConfig = `/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
`;

  await fs.writeFile(path.join(webPath, 'tailwind.config.js'), tailwindConfig);

  // postcss.config.js
  const postcssConfig = `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
`;

  await fs.writeFile(path.join(webPath, 'postcss.config.js'), postcssConfig);

  // index.html
  const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Web App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;

  await fs.writeFile(path.join(webPath, 'index.html'), indexHtml);

  // .env.example
  const envExample = `VITE_API_URL="http://localhost:8000"
VITE_CLERK_PUBLISHABLE_KEY="pk_..."
${includeBilling ? 'VITE_STRIPE_PUBLISHABLE_KEY="pk_test_..."\n' : ''}`;

  await fs.writeFile(path.join(webPath, '.env.example'), envExample);

  // Main app files
  const mainTsx = `import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/clerk-react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';
import './index.css';

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!clerkPubKey) {
  throw new Error('Missing Clerk Publishable Key');
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ClerkProvider publishableKey={clerkPubKey}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ClerkProvider>
  </React.StrictMode>,
);
`;

  await fs.writeFile(path.join(webPath, 'src', 'main.tsx'), mainTsx);

  // App.tsx
  const appTsx = `import { Routes, Route } from 'react-router-dom';
import { SignIn, SignUp, useAuth } from '@clerk/clerk-react';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
${includeBilling ? "import { PricingPage } from './pages/PricingPage';" : ''}
import { Layout } from './components/Layout';

function App() {
  const { isSignedIn } = useAuth();

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/sign-in/*" element={<SignIn routing="path" path="/sign-in" />} />
        <Route path="/sign-up/*" element={<SignUp routing="path" path="/sign-up" />} />
        {isSignedIn && (
          <Route path="/dashboard" element={<DashboardPage />} />
        )}
        ${includeBilling ? '<Route path="/pricing" element={<PricingPage />} />' : ''}
      </Routes>
    </Layout>
  );
}

export default App;
`;

  await fs.writeFile(path.join(webPath, 'src', 'App.tsx'), appTsx);

  // CSS
  const indexCss = `@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  html {
    font-family: system-ui, sans-serif;
  }
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'index.css'), indexCss);

  // Layout component
  const layoutComponent = `import { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <Link to="/" className="text-xl font-bold text-gray-900">
                Your App
              </Link>
              <nav className="hidden md:flex space-x-6">
                <Link
                  to="/"
                  className={\`text-sm font-medium \${
                    location.pathname === '/' 
                      ? 'text-blue-600' 
                      : 'text-gray-500 hover:text-gray-900'
                  }\`}
                >
                  Home
                </Link>
                ${includeBilling ? `<Link
                  to="/pricing"
                  className={\`text-sm font-medium \${
                    location.pathname === '/pricing' 
                      ? 'text-blue-600' 
                      : 'text-gray-500 hover:text-gray-900'
                  }\`}
                >
                  Pricing
                </Link>` : ''}
                <SignedIn>
                  <Link
                    to="/dashboard"
                    className={\`text-sm font-medium \${
                      location.pathname === '/dashboard' 
                        ? 'text-blue-600' 
                        : 'text-gray-500 hover:text-gray-900'
                    }\`}
                  >
                    Dashboard
                  </Link>
                </SignedIn>
              </nav>
            </div>
            <div className="flex items-center space-x-4">
              <SignedOut>
                <Link
                  to="/sign-in"
                  className="text-sm font-medium text-gray-500 hover:text-gray-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/sign-up"
                  className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  Sign Up
                </Link>
              </SignedOut>
              <SignedIn>
                <UserButton />
              </SignedIn>
            </div>
          </div>
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'components', 'Layout.tsx'), layoutComponent);

  // HomePage
  const homePage = `import { Link } from 'react-router-dom';
import { SignedIn, SignedOut } from '@clerk/clerk-react';

export function HomePage() {
  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-6xl">
            Welcome to Your App
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-600">
            A rapid development monorepo built with TypeScript, React, and modern tools.
          </p>
          <div className="mt-10 flex items-center justify-center gap-x-6">
            <SignedOut>
              <Link
                to="/sign-up"
                className="rounded-md bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Get started
              </Link>
              <Link
                to="/sign-in"
                className="text-sm font-semibold leading-6 text-gray-900"
              >
                Sign in <span aria-hidden="true">→</span>
              </Link>
            </SignedOut>
            <SignedIn>
              <Link
                to="/dashboard"
                className="rounded-md bg-blue-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Go to Dashboard
              </Link>
            </SignedIn>
          </div>
        </div>
      </div>
    </div>
  );
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'pages', 'HomePage.tsx'), homePage);

  // DashboardPage
  const dashboardPage = `import { useUser } from '@clerk/clerk-react';

export function DashboardPage() {
  const { user } = useUser();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">
          Welcome back, {user?.firstName || user?.emailAddresses[0]?.emailAddress}!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Quick Stats</h3>
          <p className="text-3xl font-bold text-blue-600">42</p>
          <p className="text-sm text-gray-500">Items created</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Activity</h3>
          <p className="text-3xl font-bold text-green-600">98%</p>
          <p className="text-sm text-gray-500">Uptime this month</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Performance</h3>
          <p className="text-3xl font-bold text-purple-600">2.4s</p>
          <p className="text-sm text-gray-500">Average response time</p>
        </div>
      </div>

      <div className="mt-8 bg-white rounded-lg shadow-sm border">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b border-gray-100">
              <div>
                <p className="font-medium text-gray-900">Account created</p>
                <p className="text-sm text-gray-500">You joined the platform</p>
              </div>
              <span className="text-sm text-gray-400">Just now</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'pages', 'DashboardPage.tsx'), dashboardPage);

  // API hooks
  const apiHooks = `import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, CreateUserRequest, UpdateUserRequest } from '@repo/shared-types';

const API_URL = import.meta.env.VITE_API_URL;

// User API hooks
export function useCurrentUser() {
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: async (): Promise<User> => {
      const response = await fetch(\`\${API_URL}/api/users/me\`, {
        headers: {
          'Authorization': \`Bearer \${await window.Clerk?.session?.getToken()}\`,
        },
      });
      if (!response.ok) throw new Error('Failed to fetch user');
      return response.json();
    },
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: CreateUserRequest): Promise<User> => {
      const response = await fetch(\`\${API_URL}/api/users\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to create user');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: UpdateUserRequest): Promise<User> => {
      const response = await fetch(\`\${API_URL}/api/users/me\`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': \`Bearer \${await window.Clerk?.session?.getToken()}\`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update user');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'hooks', 'api.ts'), apiHooks);

  // Generate pricing page if billing is enabled
  if (includeBilling) {
    const pricingPage = `import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY!);

const plans = [
  {
    name: 'Basic',
    price: '$9',
    interval: 'month',
    features: ['Feature 1', 'Feature 2', 'Feature 3'],
    stripePriceId: 'price_basic',
  },
  {
    name: 'Pro',
    price: '$19',
    interval: 'month',
    features: ['Everything in Basic', 'Feature 4', 'Feature 5', 'Priority support'],
    stripePriceId: 'price_pro',
    popular: true,
  },
];

export function PricingPage() {
  const handleSubscribe = async (stripePriceId: string) => {
    const stripe = await stripePromise;
    if (!stripe) return;

    const response = await fetch(\`\${import.meta.env.VITE_API_URL}/api/billing/checkout\`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': \`Bearer \${await window.Clerk?.session?.getToken()}\`,
      },
      body: JSON.stringify({
        planId: stripePriceId,
        successUrl: \`\${window.location.origin}/dashboard?success=true\`,
        cancelUrl: \`\${window.location.origin}/pricing?canceled=true\`,
      }),
    });

    const { sessionId } = await response.json();
    
    const { error } = await stripe.redirectToCheckout({ sessionId });
    if (error) {
      console.error('Stripe error:', error);
    }
  };

  return (
    <div className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
            Choose Your Plan
          </h1>
          <p className="mt-4 text-lg text-gray-600">
            Start free and scale as you grow
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:gap-12">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={\`relative rounded-2xl border p-8 \${
                plan.popular
                  ? 'border-blue-600 ring-2 ring-blue-600'
                  : 'border-gray-200'
              }\`}
            >
              {plan.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                  <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-medium">
                    Most Popular
                  </span>
                </div>
              )}
              
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900">{plan.name}</h3>
                <div className="mt-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-lg text-gray-500">/{plan.interval}</span>
                </div>
              </div>

              <ul className="mt-8 space-y-4">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center">
                    <svg
                      className="h-5 w-5 text-green-500 mr-3"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path d="M5 13l4 4L19 7"></path>
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSubscribe(plan.stripePriceId)}
                className={\`mt-8 w-full rounded-lg px-4 py-3 text-sm font-semibold \${
                  plan.popular
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                }\`}
              >
                Get Started
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
`;

    await fs.writeFile(path.join(webPath, 'src', 'pages', 'PricingPage.tsx'), pricingPage);
  }

  // vite-env.d.ts
  const viteEnv = `/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_CLERK_PUBLISHABLE_KEY: string;
  ${includeBilling ? 'readonly VITE_STRIPE_PUBLISHABLE_KEY: string;' : ''}
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare global {
  interface Window {
    Clerk?: {
      session?: {
        getToken(): Promise<string>;
      };
    };
  }
}
`;

  await fs.writeFile(path.join(webPath, 'src', 'vite-env.d.ts'), viteEnv);
}