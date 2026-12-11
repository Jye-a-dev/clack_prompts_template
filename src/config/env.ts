import dotenv from 'dotenv';
import { z } from 'zod';
import { loadLocalConfig } from '../lib/config-loader.js';
import { ConfigError } from '../lib/errors.js';

export const EnvSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  API_BASE_URL: z.string().url().default('http://localhost:3000/api'),
});

export type RuntimeConfig = z.infer<typeof EnvSchema> & {
  configSource: string | null;
};

export interface ConfigOverrides {
  configPath?: string;
  appEnv?: string;
  logLevel?: string;
  apiBaseUrl?: string;
}

export async function loadRuntimeConfig(overrides: ConfigOverrides = {}): Promise<RuntimeConfig> {
  // Load .env silently so stdout stays clean for piping.
  dotenv.config({ quiet: true });

  const { config: fileConfig, sourcePath } = await loadLocalConfig(overrides.configPath);

  // Precedence: CLI Flags > OS Env / .env > local .clackclirc.json / config.json > defaults
  const merged = {
    APP_ENV: overrides.appEnv ?? process.env.APP_ENV ?? fileConfig.appEnv,
    LOG_LEVEL: overrides.logLevel ?? process.env.LOG_LEVEL ?? fileConfig.logLevel,
    API_BASE_URL: overrides.apiBaseUrl ?? process.env.API_BASE_URL ?? fileConfig.apiBaseUrl,
  };

  const parsed = EnvSchema.safeParse(merged);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`)
      .join('; ');
    throw new ConfigError(`Configuration validation failed: ${issues}`);
  }

  return {
    ...parsed.data,
    configSource: sourcePath,
  };
}
