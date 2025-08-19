import inquirer from 'inquirer';
import chalk from 'chalk';
import path from 'path';
import { ProjectConfig } from './types';

export async function getProjectConfig(
  projectName?: string,
  options?: any
): Promise<ProjectConfig> {
  const questions: any[] = [];

  // Project name
  if (!projectName) {
    questions.push({
      type: 'input',
      name: 'projectName',
      message: 'What is your project name?',
      default: 'my-rapid-project',
      validate: (input: string) => {
        if (!input.trim()) return 'Project name is required';
        if (!/^[a-z0-9-]+$/.test(input)) {
          return 'Project name must contain only lowercase letters, numbers, and hyphens';
        }
        return true;
      },
    });
  }

  // Frontend selection (if not specified via flags)
  if (!options?.web && !options?.mobile) {
    questions.push({
      type: 'checkbox',
      name: 'frontends',
      message: 'Which frontends would you like to include?',
      choices: [
        { name: '🌐 Web App (React + Vite)', value: 'web', checked: true },
        { name: '📱 Mobile App (React Native + Expo)', value: 'mobile', checked: false },
      ],
      validate: (input: string[]) => {
        if (input.length === 0) return 'Please select at least one frontend';
        return true;
      },
    });
  }

  // Billing support (if not specified via flag)
  if (!options?.billing) {
    questions.push({
      type: 'confirm',
      name: 'includeBilling',
      message: '💳 Include billing support (Stripe integration)?',
      default: false,
    });
  }

  // Package manager (if not specified via flag)
  if (!options?.npm) {
    questions.push({
      type: 'list',
      name: 'packageManager',
      message: 'Which package manager would you like to use?',
      choices: [
        { name: '⚡ pnpm (recommended for monorepos)', value: 'pnpm' },
        { name: '📦 npm', value: 'npm' },
      ],
      default: 'pnpm',
    });
  }

  const answers = questions.length > 0 ? await inquirer.prompt(questions) : {};

  // Build config from answers and options
  const finalProjectName = projectName || answers.projectName;
  const frontends: ('web' | 'mobile')[] = [];
  
  if (options?.web || answers.frontends?.includes('web')) frontends.push('web');
  if (options?.mobile || answers.frontends?.includes('mobile')) frontends.push('mobile');
  
  // Default to web if nothing selected
  if (frontends.length === 0) frontends.push('web');

  const config: ProjectConfig = {
    projectName: finalProjectName,
    projectPath: path.resolve(process.cwd(), finalProjectName),
    frontends,
    includeBilling: options?.billing || answers.includeBilling || false,
    packageManager: options?.npm ? 'npm' : (answers.packageManager || 'pnpm'),
  };

  // Display config summary
  console.log(chalk.cyan('\n📋 Project Configuration:'));
  console.log(chalk.white(`  Name: ${config.projectName}`));
  console.log(chalk.white(`  Location: ${config.projectPath}`));
  console.log(chalk.white(`  Frontends: ${config.frontends.join(', ')}`));
  console.log(chalk.white(`  Billing: ${config.includeBilling ? 'Yes' : 'No'}`));
  console.log(chalk.white(`  Package Manager: ${config.packageManager}\n`));

  return config;
}