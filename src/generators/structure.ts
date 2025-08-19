import fs from 'fs-extra';
import path from 'path';
import { ProjectConfig } from '../types';

export async function createDirectoryStructure(config: ProjectConfig): Promise<void> {
  const { projectPath, frontends } = config;

  // Root directories
  await fs.ensureDir(projectPath);
  await fs.ensureDir(path.join(projectPath, 'apps'));
  await fs.ensureDir(path.join(projectPath, 'packages'));
  await fs.ensureDir(path.join(projectPath, '.claude_context'));

  // Apps directories
  await fs.ensureDir(path.join(projectPath, 'apps', 'api'));
  
  if (frontends.includes('web')) {
    await fs.ensureDir(path.join(projectPath, 'apps', 'web'));
  }
  
  if (frontends.includes('mobile')) {
    await fs.ensureDir(path.join(projectPath, 'apps', 'mobile'));
  }

  // Packages directories
  await fs.ensureDir(path.join(projectPath, 'packages', 'shared-types'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'ui'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'utils'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'config'));

  // Package src directories
  await fs.ensureDir(path.join(projectPath, 'packages', 'ui', 'src'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'utils', 'src'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'config', 'tsconfig'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'config', 'eslint'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'config', 'prettier'));
  await fs.ensureDir(path.join(projectPath, 'packages', 'config', 'tailwind'));

  // Shared types subdirectories
  const sharedTypesPath = path.join(projectPath, 'packages', 'shared-types', 'src');
  await fs.ensureDir(path.join(sharedTypesPath, 'api'));
  await fs.ensureDir(path.join(sharedTypesPath, 'database'));
  await fs.ensureDir(path.join(sharedTypesPath, 'validation'));
  await fs.ensureDir(path.join(sharedTypesPath, 'common'));

  // API subdirectories
  const apiPath = path.join(projectPath, 'apps', 'api');
  await fs.ensureDir(path.join(apiPath, 'src'));
  await fs.ensureDir(path.join(apiPath, 'src', 'routes'));
  await fs.ensureDir(path.join(apiPath, 'src', 'plugins'));
  await fs.ensureDir(path.join(apiPath, 'src', 'lib'));
  await fs.ensureDir(path.join(apiPath, 'prisma'));

  // Web app subdirectories (if included)
  if (frontends.includes('web')) {
    const webPath = path.join(projectPath, 'apps', 'web');
    await fs.ensureDir(path.join(webPath, 'src'));
    await fs.ensureDir(path.join(webPath, 'src', 'components'));
    await fs.ensureDir(path.join(webPath, 'src', 'pages'));
    await fs.ensureDir(path.join(webPath, 'src', 'hooks'));
    await fs.ensureDir(path.join(webPath, 'src', 'lib'));
    await fs.ensureDir(path.join(webPath, 'public'));
  }

  // Mobile app subdirectories (if included)
  if (frontends.includes('mobile')) {
    const mobilePath = path.join(projectPath, 'apps', 'mobile');
    await fs.ensureDir(path.join(mobilePath, 'app'));
    await fs.ensureDir(path.join(mobilePath, 'app', '(tabs)'));
    await fs.ensureDir(path.join(mobilePath, 'app', 'auth'));
    await fs.ensureDir(path.join(mobilePath, 'src'));
    await fs.ensureDir(path.join(mobilePath, 'src', 'components'));
    await fs.ensureDir(path.join(mobilePath, 'src', 'screens'));
    await fs.ensureDir(path.join(mobilePath, 'src', 'hooks'));
    await fs.ensureDir(path.join(mobilePath, 'src', 'lib'));
    await fs.ensureDir(path.join(mobilePath, 'assets'));
  }
}