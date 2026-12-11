import type { RuntimeConfig } from '../../config/env.js';
import type { ExampleInput, ExampleResult } from './schemas.js';

export function executeExample(input: ExampleInput, config: RuntimeConfig): ExampleResult {
  const baseFiles = ['package.json', 'tsconfig.json', 'src/main.ts'];
  const templateFiles =
    input.template === 'minimal'
      ? []
      : input.template === 'standard'
        ? ['src/config/env.ts', 'src/lib/printer.ts']
        : ['src/config/env.ts', 'src/lib/printer.ts', 'src/lib/prompt.ts', 'README.md'];

  const featureFiles = input.features.map((feature) => {
    switch (feature) {
      case 'logger':
        return 'src/lib/logger.ts';
      case 'testing':
        return 'tests/cli.test.ts';
      case 'docker':
        return 'Dockerfile';
      case 'ci':
        return '.github/workflows/ci.yml';
    }
  });

  return {
    ok: true,
    command: 'example',
    project: input.name,
    template: input.template,
    features: [...input.features],
    confirmed: input.confirmed,
    environment: {
      appEnv: config.APP_ENV,
      logLevel: config.LOG_LEVEL,
      apiBaseUrl: config.API_BASE_URL,
      configSource: config.configSource,
    },
    filesPlanned: [...baseFiles, ...templateFiles, ...featureFiles],
    timestamp: new Date().toISOString(),
  };
}
