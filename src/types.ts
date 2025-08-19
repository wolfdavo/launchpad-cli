export interface ProjectConfig {
  projectName: string;
  projectPath: string;
  frontends: ('web' | 'mobile')[];
  includeBilling: boolean;
  packageManager: 'pnpm' | 'npm';
}

export interface TemplateFile {
  path: string;
  content: string;
  mustacheData?: Record<string, any>;
}

export interface AppDependencies {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  scripts: Record<string, string>;
}