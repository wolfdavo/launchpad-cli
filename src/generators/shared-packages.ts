import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateSharedPackages(config: ProjectConfig): Promise<void> {
  const { projectPath, includeBilling } = config;
  const packagesPath = path.join(projectPath, 'packages');

  await generateSharedTypes(packagesPath, includeBilling);
  await generateUIPackage(packagesPath);
  await generateUtilsPackage(packagesPath);
  await generateConfigPackage(packagesPath);
}

async function generateSharedTypes(packagesPath: string, includeBilling: boolean): Promise<void> {
  const sharedTypesPath = path.join(packagesPath, 'shared-types');

  // package.json
  const packageJson = {
    name: '@repo/shared-types',
    version: '1.0.0',
    private: true,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    scripts: {
      build: 'tsc',
      dev: 'tsc --watch',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts',
      'lint:fix': 'eslint src --ext .ts --fix',
      clean: 'rm -rf dist',
    },
    dependencies: {
      zod: '^3.22.4',
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      typescript: '^5.2.2',
    },
  };

  await fs.writeJSON(path.join(sharedTypesPath, 'package.json'), packageJson, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      outDir: './dist',
      rootDir: './src',
      declaration: true,
      declarationMap: true,
    },
    include: ['src/**/*'],
    exclude: ['node_modules', 'dist'],
  };

  await fs.writeJSON(path.join(sharedTypesPath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // API types
  const apiTypes = `import { z } from 'zod';

// User types
export const CreateUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  clerkId: z.string(),
});

export type CreateUserRequest = z.infer<typeof CreateUserSchema>;

export const UpdateUserSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

export type UpdateUserRequest = z.infer<typeof UpdateUserSchema>;

export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  clerkId: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type User = z.infer<typeof UserSchema>;
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'api', 'user.ts'), apiTypes);

  // Auth types
  const authTypes = `import { z } from 'zod';

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export type LoginRequest = z.infer<typeof LoginSchema>;

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(1, 'Name is required'),
});

export type RegisterRequest = z.infer<typeof RegisterSchema>;

export const AuthResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
  }),
  token: z.string(),
});

export type AuthResponse = z.infer<typeof AuthResponseSchema>;
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'api', 'auth.ts'), authTypes);

  // Common API types
  const commonTypes = `import { z } from 'zod';

export const ApiResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  data: z.any().optional(),
  error: z.string().optional(),
});

export type ApiResponse<T = any> = {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
};

export const PaginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  total: z.number(),
  totalPages: z.number(),
});

export type Pagination = z.infer<typeof PaginationSchema>;

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    data: z.array(itemSchema),
    pagination: PaginationSchema,
  });

export type PaginatedResponse<T> = {
  data: T[];
  pagination: Pagination;
};
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'common', 'api.ts'), commonTypes);

  // Utility types
  const utilityTypes = `export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredBy<T, K extends keyof T> = T & Required<Pick<T, K>>;

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type NonNullable<T> = T extends null | undefined ? never : T;

export type ValueOf<T> = T[keyof T];

export type ArrayElement<ArrayType extends readonly unknown[]> =
  ArrayType extends readonly (infer ElementType)[] ? ElementType : never;

export type Awaited<T> = T extends PromiseLike<infer U> ? U : T;
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'common', 'utils.ts'), utilityTypes);

  // Database types
  const databaseTypes = `// Re-export Prisma types
export * from '@prisma/client';
export type { Prisma } from '@prisma/client';

// Custom database types
export interface DatabaseConnection {
  url: string;
  maxConnections?: number;
  idleTimeout?: number;
}

export interface Migration {
  id: string;
  name: string;
  appliedAt: Date;
  checksum: string;
}
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'database', 'index.ts'), databaseTypes);

  // Validation schemas
  const userValidation = `import { z } from 'zod';

export const CreateUserSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
  clerkId: z.string().min(1, 'Clerk ID is required'),
});

export const UpdateUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name too long').optional(),
  email: z.string().email('Invalid email address').optional(),
});

export const UserParamsSchema = z.object({
  id: z.string().cuid('Invalid user ID'),
});
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'validation', 'user.ts'), userValidation);

  const authValidation = `import { z } from 'zod';

export const EmailSchema = z.string().email('Invalid email address');

export const PasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const LoginSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const RegisterSchema = z.object({
  email: EmailSchema,
  password: PasswordSchema,
  name: z.string().min(1, 'Name is required').max(100, 'Name too long'),
});

export const ForgotPasswordSchema = z.object({
  email: EmailSchema,
});

export const ResetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  password: PasswordSchema,
});
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'validation', 'auth.ts'), authValidation);

  // Billing types and validation (if enabled)
  if (includeBilling) {
    const billingTypes = `import { z } from 'zod';

// Plan types
export const PlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number().int().min(0), // in cents
  currency: z.string().default('usd'),
  interval: z.enum(['month', 'year']),
  features: z.array(z.string()),
  stripePriceId: z.string(),
});

export type Plan = z.infer<typeof PlanSchema>;

// Subscription types
export const SubscriptionStatusSchema = z.enum([
  'active',
  'canceled',
  'incomplete',
  'incomplete_expired',
  'past_due',
  'trialing',
  'unpaid',
]);

export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

export const SubscriptionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  planId: z.string(),
  stripeSubscriptionId: z.string(),
  status: SubscriptionStatusSchema,
  currentPeriodStart: z.date(),
  currentPeriodEnd: z.date(),
  cancelAtPeriodEnd: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type Subscription = z.infer<typeof SubscriptionSchema>;

// Checkout types
export const CreateCheckoutSessionSchema = z.object({
  planId: z.string().min(1, 'Plan ID is required'),
  successUrl: z.string().url('Invalid success URL'),
  cancelUrl: z.string().url('Invalid cancel URL'),
});

export type CreateCheckoutSessionRequest = z.infer<typeof CreateCheckoutSessionSchema>;

export const CheckoutSessionResponseSchema = z.object({
  sessionId: z.string(),
  url: z.string().url(),
});

export type CheckoutSessionResponse = z.infer<typeof CheckoutSessionResponseSchema>;

// Customer portal
export const CreatePortalSessionSchema = z.object({
  returnUrl: z.string().url('Invalid return URL').optional(),
});

export type CreatePortalSessionRequest = z.infer<typeof CreatePortalSessionSchema>;

export const PortalSessionResponseSchema = z.object({
  url: z.string().url(),
});

export type PortalSessionResponse = z.infer<typeof PortalSessionResponseSchema>;
`;

    await fs.writeFile(path.join(sharedTypesPath, 'src', 'api', 'billing.ts'), billingTypes);

    const billingValidation = `import { z } from 'zod';

export const CreateCheckoutSessionSchema = z.object({
  planId: z.string().cuid('Invalid plan ID'),
  successUrl: z.string().url('Invalid success URL'),
  cancelUrl: z.string().url('Invalid cancel URL'),
});

export const CreatePortalSessionSchema = z.object({
  returnUrl: z.string().url('Invalid return URL').optional(),
});

export const WebhookEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.object({
    object: z.any(),
  }),
  created: z.number(),
});

export const SubscriptionParamsSchema = z.object({
  subscriptionId: z.string().min(1, 'Subscription ID is required'),
});
`;

    await fs.writeFile(path.join(sharedTypesPath, 'src', 'validation', 'billing.ts'), billingValidation);
  }

  // Index files for re-exports
  const apiIndex = `export * from './auth';
export * from './user';
${includeBilling ? "export * from './billing';" : ''}
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'api', 'index.ts'), apiIndex);

  const validationIndex = `export * from './auth';
export * from './user';
${includeBilling ? "export * from './billing';" : ''}
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'validation', 'index.ts'), validationIndex);

  const commonIndex = `export * from './api';
export * from './utils';
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'common', 'index.ts'), commonIndex);

  // Main index
  const mainIndex = `export * from './api';
export * from './common';
export * from './database';
export * from './validation';

// Re-export commonly used schemas
export {
  CreateUserSchema,
  UpdateUserSchema,
  UserSchema,
  LoginSchema,
  RegisterSchema,
} from './validation';

${includeBilling ? `export {
  PlanSchema,
  SubscriptionSchema,
  CreateCheckoutSessionSchema,
} from './api/billing';` : ''}
`;

  await fs.writeFile(path.join(sharedTypesPath, 'src', 'index.ts'), mainIndex);
}

async function generateUIPackage(packagesPath: string): Promise<void> {
  const uiPath = path.join(packagesPath, 'ui');

  // package.json
  const packageJson = {
    name: '@repo/ui',
    version: '1.0.0',
    private: true,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    scripts: {
      build: 'tsc',
      dev: 'tsc --watch',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts,.tsx',
      'lint:fix': 'eslint src --ext .ts,.tsx --fix',
      clean: 'rm -rf dist',
    },
    dependencies: {
      react: '^18.2.0',
      'react-dom': '^18.2.0',
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      '@types/react': '^18.2.37',
      '@types/react-dom': '^18.2.15',
      typescript: '^5.2.2',
    },
    peerDependencies: {
      react: '^18.2.0',
      'react-dom': '^18.2.0',
    },
  };

  await fs.writeJSON(path.join(uiPath, 'package.json'), packageJson, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      outDir: './dist',
      rootDir: './src',
      declaration: true,
      declarationMap: true,
      jsx: 'react-jsx',
    },
    include: ['src/**/*'],
    exclude: ['node_modules', 'dist'],
  };

  await fs.writeJSON(path.join(uiPath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // Button component
  const buttonComponent = `import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseClasses = 'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';
  
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-600 text-white hover:bg-gray-700 focus:ring-gray-500',
    outline: 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-blue-500',
    ghost: 'text-gray-700 hover:bg-gray-100 focus:ring-gray-500',
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm rounded-md',
    md: 'px-4 py-2 text-sm rounded-md',
    lg: 'px-6 py-3 text-base rounded-lg',
  };

  const classes = \`\${baseClasses} \${variantClasses[variant]} \${sizeClasses[size]} \${className}\`;

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
`;

  await fs.ensureDir(path.join(uiPath, 'src'));
  await fs.writeFile(path.join(uiPath, 'src', 'Button.tsx'), buttonComponent);

  // Input component
  const inputComponent = `import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helpText?: string;
}

export function Input({
  label,
  error,
  helpText,
  className = '',
  id,
  ...props
}: InputProps) {
  const inputId = id || \`input-\${Math.random().toString(36).substring(2, 9)}\`;
  
  const inputClasses = \`
    block w-full rounded-md border-gray-300 shadow-sm
    focus:border-blue-500 focus:ring-blue-500
    disabled:bg-gray-50 disabled:text-gray-500
    \${error ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}
    \${className}
  \`.trim();

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={inputClasses}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      {helpText && !error && (
        <p className="mt-1 text-sm text-gray-500">{helpText}</p>
      )}
    </div>
  );
}
`;

  await fs.writeFile(path.join(uiPath, 'src', 'Input.tsx'), inputComponent);

  // Card component
  const cardComponent = `import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export function Card({ children, className = '', padding = 'md' }: CardProps) {
  const paddingClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  const classes = \`
    bg-white rounded-lg border border-gray-200 shadow-sm
    \${paddingClasses[padding]}
    \${className}
  \`.trim();

  return <div className={classes}>{children}</div>;
}

export function CardHeader({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={\`mb-4 \${className}\`}>{children}</div>;
}

export function CardTitle({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h3 className={\`text-lg font-semibold text-gray-900 \${className}\`}>{children}</h3>;
}

export function CardContent({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={className}>{children}</div>;
}
`;

  await fs.writeFile(path.join(uiPath, 'src', 'Card.tsx'), cardComponent);

  // Main index
  const uiIndex = `export * from './Button';
export * from './Input';
export * from './Card';
`;

  await fs.writeFile(path.join(uiPath, 'src', 'index.ts'), uiIndex);
}

async function generateUtilsPackage(packagesPath: string): Promise<void> {
  const utilsPath = path.join(packagesPath, 'utils');

  // package.json
  const packageJson = {
    name: '@repo/utils',
    version: '1.0.0',
    private: true,
    main: './dist/index.js',
    types: './dist/index.d.ts',
    scripts: {
      build: 'tsc',
      dev: 'tsc --watch',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts',
      'lint:fix': 'eslint src --ext .ts --fix',
      clean: 'rm -rf dist',
    },
    dependencies: {
      zod: '^3.22.4',
    },
    devDependencies: {
      '@repo/config': 'workspace:*',
      typescript: '^5.2.2',
    },
  };

  await fs.writeJSON(path.join(utilsPath, 'package.json'), packageJson, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      outDir: './dist',
      rootDir: './src',
      declaration: true,
      declarationMap: true,
    },
    include: ['src/**/*'],
    exclude: ['node_modules', 'dist'],
  };

  await fs.writeJSON(path.join(utilsPath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // Date utilities
  const dateUtils = `export function formatDate(date: Date | string, format: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  
  if (format === 'relative') {
    return formatRelativeDate(d);
  }
  
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: format === 'long' ? 'long' : 'short',
    day: 'numeric',
  });
}

export function formatRelativeDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - d.getTime()) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return \`\${Math.floor(diffInSeconds / 60)} minutes ago\`;
  if (diffInSeconds < 86400) return \`\${Math.floor(diffInSeconds / 3600)} hours ago\`;
  if (diffInSeconds < 604800) return \`\${Math.floor(diffInSeconds / 86400)} days ago\`;
  
  return formatDate(d, 'short');
}

export function isValidDate(date: any): date is Date {
  return date instanceof Date && !isNaN(date.getTime());
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'date.ts'), dateUtils);

  // String utilities
  const stringUtils = `export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function camelCase(str: string): string {
  return str
    .replace(/(?:^\\w|[A-Z]|\\b\\w)/g, (word, index) => {
      return index === 0 ? word.toLowerCase() : word.toUpperCase();
    })
    .replace(/\\s+/g, '');
}

export function kebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\\s_]+/g, '-')
    .toLowerCase();
}

export function truncate(str: string, length: number, suffix: string = '...'): string {
  if (str.length <= length) return str;
  return str.substring(0, length - suffix.length) + suffix;
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\\w\\s-]/g, '')
    .replace(/[\\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function isEmail(email: string): boolean {
  const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
  return emailRegex.test(email);
}

export function isUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'string.ts'), stringUtils);

  // Array utilities
  const arrayUtils = `export function unique<T>(array: T[]): T[] {
  return [...new Set(array)];
}

export function uniqueBy<T>(array: T[], keyFn: (item: T) => any): T[] {
  const seen = new Set();
  return array.filter(item => {
    const key = keyFn(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function groupBy<T>(array: T[], keyFn: (item: T) => string): Record<string, T[]> {
  return array.reduce((groups, item) => {
    const key = keyFn(item);
    if (!groups[key]) groups[key] = [];
    groups[key].push(item);
    return groups;
  }, {} as Record<string, T[]>);
}

export function sortBy<T>(array: T[], keyFn: (item: T) => any, direction: 'asc' | 'desc' = 'asc'): T[] {
  return [...array].sort((a, b) => {
    const aVal = keyFn(a);
    const bVal = keyFn(b);
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
}

export function chunk<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export function shuffle<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'array.ts'), arrayUtils);

  // Object utilities
  const objectUtils = `export function pick<T extends object, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
}

export function omit<T extends object, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> {
  const result = { ...obj };
  keys.forEach(key => {
    delete result[key];
  });
  return result;
}

export function deepMerge<T extends object>(target: T, ...sources: Partial<T>[]): T {
  if (!sources.length) return target;
  const source = sources.shift();

  if (isObject(target) && isObject(source)) {
    for (const key in source) {
      if (isObject(source[key])) {
        if (!target[key]) Object.assign(target, { [key]: {} });
        deepMerge(target[key] as any, source[key] as any);
      } else {
        Object.assign(target, { [key]: source[key] });
      }
    }
  }

  return deepMerge(target, ...sources);
}

export function isObject(item: unknown): item is object {
  return item !== null && typeof item === 'object' && !Array.isArray(item);
}

export function isEmpty(obj: object): boolean {
  return Object.keys(obj).length === 0;
}

export function hasProperty<T extends object>(obj: T, prop: PropertyKey): prop is keyof T {
  return Object.prototype.hasOwnProperty.call(obj, prop);
}
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'object.ts'), objectUtils);

  // Validation utilities
  const validationUtils = `import { z } from 'zod';

export function validateWith<T>(schema: z.ZodSchema<T>, data: unknown): { success: true; data: T } | { success: false; errors: string[] } {
  try {
    const result = schema.parse(data);
    return { success: true, data: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.errors.map(err => \`\${err.path.join('.')}: \${err.message}\`),
      };
    }
    return { success: false, errors: ['Validation failed'] };
  }
}

export function safeParseWith<T>(schema: z.ZodSchema<T>, data: unknown): T | null {
  try {
    return schema.parse(data);
  } catch {
    return null;
  }
}
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'validation.ts'), validationUtils);

  // Main index
  const utilsIndex = `export * from './array';
export * from './date';
export * from './object';
export * from './string';
export * from './validation';
`;

  await fs.writeFile(path.join(utilsPath, 'src', 'index.ts'), utilsIndex);
}

async function generateConfigPackage(packagesPath: string): Promise<void> {
  const configPath = path.join(packagesPath, 'config');

  // package.json
  const packageJson = {
    name: '@repo/config',
    version: '1.0.0',
    private: true,
    files: [
      'eslint/**',
      'prettier/**',
      'tailwind/**',
      'tsconfig/**',
    ],
  };

  await fs.writeJSON(path.join(configPath, 'package.json'), packageJson, { spaces: 2 });

  // Base TypeScript config
  const baseTsConfig = {
    compilerOptions: {
      target: 'ES2020',
      lib: ['ES2020'],
      allowJs: true,
      skipLibCheck: true,
      strict: true,
      forceConsistentCasingInFileNames: true,
      noEmit: true,
      esModuleInterop: true,
      module: 'ESNext',
      moduleResolution: 'node',
      resolveJsonModule: true,
      isolatedModules: true,
      incremental: true,
      plugins: [{ name: 'next' }],
    },
    include: ['src/**/*', '**/*.ts', '**/*.tsx'],
    exclude: ['node_modules'],
  };

  await fs.writeJSON(path.join(configPath, 'tsconfig', 'base.json'), baseTsConfig, { spaces: 2 });

  // Node TypeScript config
  const nodeTsConfig = {
    extends: './base.json',
    compilerOptions: {
      target: 'ES2020',
      lib: ['ES2020'],
      module: 'CommonJS',
      moduleResolution: 'node',
      declaration: true,
      outDir: './dist',
      rootDir: './src',
    },
  };

  await fs.writeJSON(path.join(configPath, 'tsconfig', 'node.json'), nodeTsConfig, { spaces: 2 });

  // React TypeScript config
  const reactTsConfig = {
    extends: './base.json',
    compilerOptions: {
      target: 'ES2020',
      lib: ['DOM', 'DOM.Iterable', 'ES6'],
      allowJs: true,
      skipLibCheck: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      strict: true,
      forceConsistentCasingInFileNames: true,
      module: 'ESNext',
      moduleResolution: 'node',
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      jsx: 'react-jsx',
    },
    include: ['src'],
  };

  await fs.writeJSON(path.join(configPath, 'tsconfig', 'react.json'), reactTsConfig, { spaces: 2 });

  // Main tsconfig.json
  const mainTsConfig = {
    extends: './tsconfig/base.json',
  };

  await fs.writeJSON(path.join(configPath, 'tsconfig.json'), mainTsConfig, { spaces: 2 });

  // ESLint config
  const eslintConfig = `module.exports = {
  root: true,
  extends: [
    '@eslint/js/recommended',
    '@typescript-eslint/recommended',
    'prettier',
  ],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
  rules: {
    '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    '@typescript-eslint/no-explicit-any': 'warn',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-empty-function': 'off',
  },
  ignorePatterns: ['dist/', 'node_modules/'],
};
`;

  await fs.writeFile(path.join(configPath, 'eslint', 'base.js'), eslintConfig);

  // Prettier config
  const prettierConfig = {
    semi: true,
    trailingComma: 'es5',
    singleQuote: true,
    printWidth: 100,
    tabWidth: 2,
    useTabs: false,
  };

  await fs.writeJSON(path.join(configPath, 'prettier', 'index.json'), prettierConfig, { spaces: 2 });

  // Tailwind config
  const tailwindConfig = `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eff6ff',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
        },
      },
    },
  },
  plugins: [],
};
`;

  await fs.writeFile(path.join(configPath, 'tailwind', 'base.js'), tailwindConfig);
}