#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { createProject } from './commands/create';
import { getProjectConfig } from './prompts';

const program = new Command();

program
  .name('launchpad')
  .description('🚀 LaunchPad - CLI tool for scaffolding rapid development monorepo projects')
  .version('1.0.0');

program
  .argument('[project-name]', 'Name of the project to create')
  .option('-y, --yes', 'Skip prompts and use defaults')
  .option('--web', 'Include web frontend')
  .option('--mobile', 'Include mobile frontend')
  .option('--billing', 'Include billing support')
  .option('--npm', 'Use npm instead of pnpm')
  .action(async (projectName: string | undefined, options) => {
    try {
      console.log(chalk.cyan.bold('\n🚀 LaunchPad - Project Generator\n'));

      const config = await getProjectConfig(projectName, options);
      await createProject(config);

      console.log(chalk.green.bold('\n✅ Project created successfully!\n'));
      console.log(chalk.cyan('Next steps:'));
      console.log(chalk.white(`  cd ${config.projectName}`));
      console.log(chalk.white(`  ${config.packageManager} install`));
      console.log(chalk.white(`  ${config.packageManager} dev\n`));
      
      if (config.includeBilling) {
        console.log(chalk.yellow('📝 Don\'t forget to:'));
        console.log(chalk.white('  1. Set up your Stripe account and get API keys'));
        console.log(chalk.white('  2. Configure webhook endpoints in Stripe dashboard'));
        console.log(chalk.white('  3. Update environment variables with your Stripe keys\n'));
      }

      console.log(chalk.magenta('🤖 Claude context files have been set up for enhanced AI assistance!'));
    } catch (error) {
      console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
      process.exit(1);
    }
  });

program.parse();