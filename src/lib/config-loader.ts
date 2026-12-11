import { resolve } from 'node:path';
import { z } from 'zod';
import { CliUsageError, ConfigError } from './errors.js';
import { fileExists, readJsonFile } from './fs.js';

export const FileConfigSchema = z
  .object({
    appEnv: z.enum(['development', 'staging', 'production']).optional(),
    logLevel: z.enum(['debug', 'info', 'warn', 'error']).optional(),
    apiBaseUrl: z.string().url().optional(),
  })
  .strict();

export type FileConfig = z.infer<typeof FileConfigSchema>;

export interface LoadedFileConfig {
  config: FileConfig;
  sourcePath: string | null;
}

const DEFAULT_CONFIG_CANDIDATES = ['.clackclirc.json', 'config.json'] as const;

export async function loadLocalConfig(explicitPath?: string): Promise<LoadedFileConfig> {
  let targetPath: string | null = null;

  if (explicitPath) {
    const resolved = resolve(process.cwd(), explicitPath);
    if (!fileExists(resolved)) {
      throw new CliUsageError(`Config file not found: ${resolved}`);
    }
    targetPath = resolved;
  } else {
    for (const candidate of DEFAULT_CONFIG_CANDIDATES) {
      const resolved = resolve(process.cwd(), candidate);
      if (fileExists(resolved)) {
        targetPath = resolved;
        break;
      }
    }
  }

  if (!targetPath) {
    return { config: {}, sourcePath: null };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = await readJsonFile(targetPath);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new ConfigError(`Invalid JSON in config file (${targetPath}): ${detail}`);
  }

  const result = FileConfigSchema.safeParse(parsedRaw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    throw new ConfigError(`Invalid config schema in ${targetPath}: ${issues}`);
  }

  return { config: result.data, sourcePath: targetPath };
}
