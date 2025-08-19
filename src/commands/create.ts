import fs from 'fs-extra';
import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { ProjectConfig } from '../types';
import { createDirectoryStructure } from '../generators/structure';
import { generateRootFiles } from '../generators/root-files';
import { generateApiApp } from '../generators/api-app';
import { generateWebApp } from '../generators/web-app';
import { generateMobileApp } from '../generators/mobile-app';
import { generateSharedPackages } from '../generators/shared-packages';
import { generateClaudeContext } from '../generators/claude-context';

export async function createProject(config: ProjectConfig): Promise<void> {
  const spinner = ora('Creating project structure...').start();

  try {
    // Check if directory already exists
    if (await fs.pathExists(config.projectPath)) {
      spinner.fail();
      throw new Error(`Directory ${config.projectName} already exists`);
    }

    // Create directory structure
    spinner.text = 'Creating directory structure...';
    await createDirectoryStructure(config);

    // Generate root files
    spinner.text = 'Generating root configuration files...';
    await generateRootFiles(config);

    // Generate API app (always included)
    spinner.text = 'Generating API application...';
    await generateApiApp(config);

    // Generate frontend apps based on selection
    if (config.frontends.includes('web')) {
      spinner.text = 'Generating web application...';
      await generateWebApp(config);
    }

    if (config.frontends.includes('mobile')) {
      spinner.text = 'Generating mobile application...';
      await generateMobileApp(config);
    }

    // Generate shared packages
    spinner.text = 'Generating shared packages...';
    await generateSharedPackages(config);

    // Generate Claude context files
    spinner.text = 'Setting up Claude context files...';
    await generateClaudeContext(config);

    spinner.succeed('Project structure created successfully!');

  } catch (error) {
    spinner.fail();
    throw error;
  }
}