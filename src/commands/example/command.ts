import { parseArgs } from 'node:util';
import type { RuntimeConfig } from '../../config/env.js';
import { CliUsageError } from '../../lib/errors.js';
import type { Printer } from '../../lib/printer.js';
import {
  createSpinner,
  promptConfirm,
  promptIntro,
  promptLog,
  promptMultiselect,
  promptOutro,
  promptSelect,
  promptText,
  type PromptContext,
} from '../../lib/prompt.js';
import {
  ExampleFeatureSchema,
  ExampleInputSchema,
  ExampleTemplateSchema,
  type ExampleFeature,
  type ExampleTemplate,
} from './schemas.js';
import { executeExample } from './services.js';

export const GLOBAL_PARSE_OPTIONS = {
  json: { type: 'boolean', default: false },
  yes: { type: 'boolean', short: 'y', default: false },
  'no-input': { type: 'boolean', default: false },
  verbose: { type: 'boolean', default: false },
  quiet: { type: 'boolean', short: 'q', default: false },
  config: { type: 'string' },
  help: { type: 'boolean', short: 'h', default: false },
  version: { type: 'boolean', short: 'v', default: false },
} as const;

const EXAMPLE_PARSE_OPTIONS = {
  ...GLOBAL_PARSE_OPTIONS,
  name: { type: 'string', short: 'n' },
  template: { type: 'string', short: 't' },
  features: { type: 'string', short: 'f' },
} as const;

export function getExampleHelpText(): string {
  return `Usage: clackcli example [options]

Run an interactive or non-interactive project scaffold preview.

Options:
  -n, --name <name>         Project name (default: my-clack-app)
  -t, --template <preset>   Template preset: minimal | standard | full (default: standard)
  -f, --features <list>     Comma-separated features: logger,testing,docker,ci
      --json                Output machine-readable JSON to stdout
  -y, --yes                 Skip interactive prompts and accept defaults
      --no-input            Disable interactive prompts
      --verbose             Enable verbose logging to stderr
  -q, --quiet               Suppress informational logs
      --config <path>       Path to local config JSON file
  -h, --help                Show help for example command
`;
}

export async function runExampleCommand(params: {
  rawArgs: string[];
  config: RuntimeConfig;
  printer: Printer;
  promptCtx: PromptContext;
}): Promise<void> {
  const { rawArgs, config, printer, promptCtx } = params;

  const { values } = parseArgs({
    args: rawArgs,
    options: EXAMPLE_PARSE_OPTIONS,
    allowPositionals: true,
    strict: true,
  });

  if (values.help) {
    printer.data(getExampleHelpText());
    return;
  }

  promptIntro('clackcli — Example Command', promptCtx);

  const name =
    values.name ??
    (await promptText({
      message: 'Project name',
      placeholder: 'my-clack-app',
      defaultValue: 'my-clack-app',
      validate: (val) => {
        if (!val || val.trim().length === 0) return 'Project name is required';
        if (!/^[a-zA-Z0-9._-]+$/.test(val.trim())) {
          return 'Use only alphanumeric characters, dots, underscores, or hyphens';
        }
        return undefined;
      },
      ctx: promptCtx,
    }));

  let templateInput: ExampleTemplate;
  if (values.template !== undefined) {
    const parsedTemplate = ExampleTemplateSchema.safeParse(values.template);
    if (!parsedTemplate.success) {
      throw new CliUsageError(
        `Invalid --template "${values.template}". Expected one of: minimal, standard, full`,
      );
    }
    templateInput = parsedTemplate.data;
  } else {
    templateInput = await promptSelect<ExampleTemplate>({
      message: 'Select template preset',
      options: [
        { value: 'minimal', label: 'Minimal', hint: 'Core entrypoint only' },
        { value: 'standard', label: 'Standard', hint: 'Config, printer, and prompts' },
        { value: 'full', label: 'Full', hint: 'Includes docs and extra helpers' },
      ],
      initialValue: 'standard',
      ctx: promptCtx,
    });
  }

  let featuresInput: ExampleFeature[];
  if (values.features !== undefined) {
    const rawList = values.features
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    const parsedFeatures = ExampleFeatureSchema.array().safeParse(rawList);
    if (!parsedFeatures.success) {
      throw new CliUsageError(
        `Invalid --features "${values.features}". Allowed values: logger, testing, docker, ci`,
      );
    }
    featuresInput = parsedFeatures.data;
  } else {
    featuresInput = await promptMultiselect<ExampleFeature>({
      message: 'Select optional features',
      options: [
        { value: 'logger', label: 'Structured Logger' },
        { value: 'testing', label: 'Vitest Suite' },
        { value: 'docker', label: 'Dockerfile' },
        { value: 'ci', label: 'GitHub Actions CI' },
      ],
      initialValues: ['logger', 'testing'],
      required: false,
      ctx: promptCtx,
    });
  }

  const confirmed = await promptConfirm({
    message: `Generate plan for "${name}" (${templateInput})?`,
    initialValue: true,
    ctx: promptCtx,
  });

  const validated = ExampleInputSchema.safeParse({
    name,
    template: templateInput,
    features: featuresInput,
    confirmed,
  });

  if (!validated.success) {
    const msg = validated.error.issues.map((i) => i.message).join('; ');
    throw new CliUsageError(msg);
  }

  const spin = createSpinner(promptCtx);
  spin.start('Computing scaffold plan...');
  const result = executeExample(validated.data, config);
  spin.stop('Scaffold plan ready');

  if (printer.isJson) {
    printer.jsonOutput(result);
    return;
  }

  printer.debug(`Config source: ${config.configSource ?? 'defaults/env'}`);
  promptLog.success(
    `Planned ${result.filesPlanned.length} files for ${result.project} (${result.template})`,
    promptCtx,
  );
  printer.data(
    `Project: ${result.project} | Template: ${result.template} | Files: ${result.filesPlanned.join(', ')}`,
  );
  promptOutro('Done.', promptCtx);
}
