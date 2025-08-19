import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function generateMobileApp(config: ProjectConfig): Promise<void> {
  const { projectPath, projectName, includeBilling } = config;
  const mobilePath = path.join(projectPath, 'apps', 'mobile');

  // package.json
  const packageJson = {
    name: 'mobile',
    version: '1.0.0',
    private: true,
    scripts: {
      start: 'expo start',
      android: 'expo start --android',
      ios: 'expo start --ios',
      web: 'expo start --web',
      build: 'eas build',
      submit: 'eas submit',
      update: 'eas update',
      'type-check': 'tsc --noEmit',
      lint: 'eslint src --ext .ts,.tsx',
      'lint:fix': 'eslint src --ext .ts,.tsx --fix',
      clean: 'expo r -c',
    },
    dependencies: {
      '@clerk/clerk-expo': '^0.20.4',
      '@expo/vector-icons': '^13.0.0',
      '@react-navigation/native': '^6.1.9',
      '@react-navigation/native-stack': '^6.9.17',
      '@repo/shared-types': 'workspace:*',
      '@tanstack/react-query': '^5.8.4',
      expo: '~49.0.15',
      'expo-constants': '~14.4.2',
      'expo-linking': '~5.0.2',
      'expo-router': '~2.0.0',
      'expo-secure-store': '~12.3.1',
      'expo-status-bar': '~1.6.0',
      nativewind: '^2.0.11',
      react: '18.2.0',
      'react-dom': '18.2.0',
      'react-hook-form': '^7.47.0',
      'react-native': '0.72.6',
      'react-native-safe-area-context': '4.6.3',
      'react-native-screens': '~3.22.0',
      zod: '^3.22.4',
      ...(includeBilling && {
        '@stripe/stripe-react-native': '^0.37.2',
      }),
    },
    devDependencies: {
      '@babel/core': '^7.20.0',
      '@repo/config': 'workspace:*',
      '@types/react': '~18.2.14',
      tailwindcss: '^3.3.0',
      typescript: '^5.1.3',
    },
  };

  await fs.writeJSON(path.join(mobilePath, 'package.json'), packageJson, { spaces: 2 });

  // app.json
  const appConfig = {
    expo: {
      name: projectName,
      slug: projectName,
      version: '1.0.0',
      orientation: 'portrait',
      icon: './assets/icon.png',
      userInterfaceStyle: 'light',
      splash: {
        image: './assets/splash.png',
        resizeMode: 'contain',
        backgroundColor: '#ffffff',
      },
      assetBundlePatterns: ['**/*'],
      ios: {
        supportsTablet: true,
      },
      android: {
        adaptiveIcon: {
          foregroundImage: './assets/adaptive-icon.png',
          backgroundColor: '#ffffff',
        },
      },
      web: {
        favicon: './assets/favicon.png',
      },
      plugins: [
        'expo-router',
        [
          '@clerk/clerk-expo/plugin',
          {
            enableDevelopmentBuild: true,
          },
        ],
      ],
      scheme: projectName,
      extra: {
        router: {
          origin: false,
        },
        eas: {
          projectId: 'your-project-id',
        },
      },
    },
  };

  await fs.writeJSON(path.join(mobilePath, 'app.json'), appConfig, { spaces: 2 });

  // tsconfig.json
  const tsConfig = {
    extends: '@repo/config/tsconfig.json',
    compilerOptions: {
      strict: true,
    },
    include: ['**/*.ts', '**/*.tsx', '.expo/types/**/*.ts', 'expo-env.d.ts'],
  };

  await fs.writeJSON(path.join(mobilePath, 'tsconfig.json'), tsConfig, { spaces: 2 });

  // babel.config.js
  const babelConfig = `module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['nativewind/babel'],
  };
};
`;

  await fs.writeFile(path.join(mobilePath, 'babel.config.js'), babelConfig);

  // tailwind.config.js
  const tailwindConfig = `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
}
`;

  await fs.writeFile(path.join(mobilePath, 'tailwind.config.js'), tailwindConfig);

  // .env.example
  const envExample = `EXPO_PUBLIC_API_URL="http://localhost:8000"
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_..."
${includeBilling ? 'EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."\n' : ''}`;

  await fs.writeFile(path.join(mobilePath, '.env.example'), envExample);

  // App entry point with Expo Router
  const appTsx = `import { ClerkProvider } from '@clerk/clerk-expo';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

const queryClient = new QueryClient();

const tokenCache = {
  async getToken(key: string) {
    try {
      return SecureStore.getItemAsync(key);
    } catch (err) {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};

const publishableKey = Constants.expoConfig?.extra?.clerkPublishableKey;

if (!publishableKey) {
  throw new Error(
    'Missing Publishable Key. Please set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY in your .env'
  );
}

export default function RootLayout() {
  return (
    <ClerkProvider tokenCache={tokenCache} publishableKey={publishableKey}>
      <QueryClientProvider client={queryClient}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="auth" options={{ headerShown: false }} />
        </Stack>
        <StatusBar style="auto" />
      </QueryClientProvider>
    </ClerkProvider>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', '_layout.tsx'), appTsx);

  // Tabs layout
  const tabsLayout = `import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#2563eb',
        headerStyle: {
          backgroundColor: '#f8fafc',
        },
        headerShadowVisible: false,
        tabBarStyle: {
          backgroundColor: '#ffffff',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={24} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={24} color={color} />
          ),
        }}
      />
      ${includeBilling ? `<Tabs.Screen
        name="pricing"
        options={{
          title: 'Pricing',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'card' : 'card-outline'} size={24} color={color} />
          ),
        }}
      />` : ''}
    </Tabs>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', '(tabs)', '_layout.tsx'), tabsLayout);

  // Home screen
  const homeScreen = `import { View, Text, TouchableOpacity } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';

export default function HomeScreen() {
  const { isSignedIn } = useAuth();

  return (
    <View className="flex-1 bg-white justify-center items-center px-6">
      <Text className="text-4xl font-bold text-gray-900 text-center mb-4">
        Welcome to Your App
      </Text>
      <Text className="text-lg text-gray-600 text-center mb-8">
        A rapid development mobile app built with React Native and Expo.
      </Text>
      
      {isSignedIn ? (
        <TouchableOpacity
          className="bg-blue-600 px-6 py-3 rounded-lg"
          onPress={() => router.push('/dashboard')}
        >
          <Text className="text-white font-semibold">Go to Dashboard</Text>
        </TouchableOpacity>
      ) : (
        <View className="space-y-4">
          <Link href="/auth/sign-up" asChild>
            <TouchableOpacity className="bg-blue-600 px-6 py-3 rounded-lg">
              <Text className="text-white font-semibold text-center">Get Started</Text>
            </TouchableOpacity>
          </Link>
          <Link href="/auth/sign-in" asChild>
            <TouchableOpacity className="border border-gray-300 px-6 py-3 rounded-lg">
              <Text className="text-gray-700 font-semibold text-center">Sign In</Text>
            </TouchableOpacity>
          </Link>
        </View>
      )}
    </View>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', '(tabs)', 'index.tsx'), homeScreen);

  // Dashboard screen
  const dashboardScreen = `import { View, Text, ScrollView } from 'react-native';
import { useUser } from '@clerk/clerk-expo';
import { Redirect } from 'expo-router';

export default function DashboardScreen() {
  const { user, isSignedIn } = useUser();

  if (!isSignedIn) {
    return <Redirect href="/auth/sign-in" />;
  }

  return (
    <ScrollView className="flex-1 bg-gray-50">
      <View className="p-6">
        <Text className="text-3xl font-bold text-gray-900 mb-2">Dashboard</Text>
        <Text className="text-gray-600 mb-8">
          Welcome back, {user?.firstName || user?.emailAddresses[0]?.emailAddress}!
        </Text>

        <View className="space-y-4">
          <View className="bg-white p-6 rounded-lg shadow-sm">
            <Text className="text-lg font-medium text-gray-900 mb-2">Quick Stats</Text>
            <Text className="text-3xl font-bold text-blue-600">42</Text>
            <Text className="text-sm text-gray-500">Items created</Text>
          </View>
          
          <View className="bg-white p-6 rounded-lg shadow-sm">
            <Text className="text-lg font-medium text-gray-900 mb-2">Activity</Text>
            <Text className="text-3xl font-bold text-green-600">98%</Text>
            <Text className="text-sm text-gray-500">Uptime this month</Text>
          </View>
          
          <View className="bg-white p-6 rounded-lg shadow-sm">
            <Text className="text-lg font-medium text-gray-900 mb-2">Performance</Text>
            <Text className="text-3xl font-bold text-purple-600">2.4s</Text>
            <Text className="text-sm text-gray-500">Average response time</Text>
          </View>
        </View>

        <View className="mt-8 bg-white rounded-lg shadow-sm p-6">
          <Text className="text-xl font-semibold text-gray-900 mb-4">Recent Activity</Text>
          <View className="py-3 border-b border-gray-100">
            <Text className="font-medium text-gray-900">Account created</Text>
            <Text className="text-sm text-gray-500">You joined the platform</Text>
            <Text className="text-sm text-gray-400 mt-1">Just now</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', '(tabs)', 'dashboard.tsx'), dashboardScreen);

  // Auth screens
  const signInScreen = `import { SignIn } from '@clerk/clerk-expo';
import { View } from 'react-native';

export default function SignInScreen() {
  return (
    <View className="flex-1 justify-center bg-white">
      <SignIn />
    </View>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', 'auth', 'sign-in.tsx'), signInScreen);

  const signUpScreen = `import { SignUp } from '@clerk/clerk-expo';
import { View } from 'react-native';

export default function SignUpScreen() {
  return (
    <View className="flex-1 justify-center bg-white">
      <SignUp />
    </View>
  );
}
`;

  await fs.writeFile(path.join(mobilePath, 'app', 'auth', 'sign-up.tsx'), signUpScreen);

  // API hooks
  const apiHooks = `import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { User, CreateUserRequest, UpdateUserRequest } from '@repo/shared-types';
import { useAuth } from '@clerk/clerk-expo';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// User API hooks
export function useCurrentUser() {
  const { getToken } = useAuth();
  
  return useQuery({
    queryKey: ['user', 'me'],
    queryFn: async (): Promise<User> => {
      const token = await getToken();
      const response = await fetch(\`\${API_URL}/api/users/me\`, {
        headers: {
          'Authorization': \`Bearer \${token}\`,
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
  const { getToken } = useAuth();
  
  return useMutation({
    mutationFn: async (data: UpdateUserRequest): Promise<User> => {
      const token = await getToken();
      const response = await fetch(\`\${API_URL}/api/users/me\`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': \`Bearer \${token}\`,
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

  await fs.writeFile(path.join(mobilePath, 'src', 'hooks', 'api.ts'), apiHooks);

  // Generate pricing screen if billing is enabled
  if (includeBilling) {
    const pricingScreen = `import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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

export default function PricingScreen() {
  const handleSubscribe = async (stripePriceId: string) => {
    // Implement Stripe checkout for React Native
    console.log('Subscribe to:', stripePriceId);
  };

  return (
    <ScrollView className="flex-1 bg-white">
      <View className="p-6">
        <Text className="text-3xl font-bold text-gray-900 text-center mb-4">
          Choose Your Plan
        </Text>
        <Text className="text-lg text-gray-600 text-center mb-8">
          Start free and scale as you grow
        </Text>

        <View className="space-y-6">
          {plans.map((plan) => (
            <View
              key={plan.name}
              className={\`bg-white border-2 rounded-xl p-6 \${
                plan.popular ? 'border-blue-600' : 'border-gray-200'
              }\`}
            >
              {plan.popular && (
                <View className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <View className="bg-blue-600 px-4 py-1 rounded-full">
                    <Text className="text-white text-sm font-medium">Most Popular</Text>
                  </View>
                </View>
              )}
              
              <Text className="text-2xl font-bold text-gray-900 text-center">{plan.name}</Text>
              <View className="flex-row justify-center items-baseline mt-4">
                <Text className="text-4xl font-bold text-gray-900">{plan.price}</Text>
                <Text className="text-lg text-gray-500">/{plan.interval}</Text>
              </View>

              <View className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <View key={feature} className="flex-row items-center">
                    <Ionicons name="checkmark" size={20} color="#10b981" />
                    <Text className="ml-3 text-gray-700">{feature}</Text>
                  </View>
                ))}
              </View>

              <TouchableOpacity
                className={\`mt-6 py-3 rounded-lg \${
                  plan.popular
                    ? 'bg-blue-600'
                    : 'bg-gray-100'
                }\`}
                onPress={() => handleSubscribe(plan.stripePriceId)}
              >
                <Text className={\`font-semibold text-center \${
                  plan.popular ? 'text-white' : 'text-gray-900'
                }\`}>
                  Get Started
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
`;

    await fs.writeFile(path.join(mobilePath, 'app', '(tabs)', 'pricing.tsx'), pricingScreen);
  }

  // expo-env.d.ts
  const expoEnv = `/// <reference types="expo/types" />

declare module 'expo-constants' {
  interface ExpoConfig {
    extra?: {
      clerkPublishableKey?: string;
      apiUrl?: string;
      stripePublishableKey?: string;
    };
  }
}
`;

  await fs.writeFile(path.join(mobilePath, 'expo-env.d.ts'), expoEnv);

  // EAS configuration
  const easConfig = {
    cli: {
      version: '>= 5.8.0',
    },
    build: {
      development: {
        developmentClient: true,
        distribution: 'internal',
      },
      preview: {
        distribution: 'internal',
      },
      production: {},
    },
    submit: {
      production: {},
    },
  };

  await fs.writeJSON(path.join(mobilePath, 'eas.json'), easConfig, { spaces: 2 });

  // Create placeholder assets directory with simple files
  await fs.ensureDir(path.join(mobilePath, 'assets'));
  
  // Create simple placeholder files for assets
  const placeholderSvg = `<svg width="1024" height="1024" viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg">
  <rect width="1024" height="1024" fill="#2563eb"/>
  <text x="512" y="512" text-anchor="middle" dy="0.35em" fill="white" font-family="Arial" font-size="200" font-weight="bold">A</text>
</svg>`;

  await fs.writeFile(path.join(mobilePath, 'assets', 'icon.svg'), placeholderSvg);
  await fs.writeFile(path.join(mobilePath, 'assets', 'adaptive-icon.svg'), placeholderSvg);
  await fs.writeFile(path.join(mobilePath, 'assets', 'splash.svg'), placeholderSvg);
  await fs.writeFile(path.join(mobilePath, 'assets', 'favicon.svg'), placeholderSvg);
}