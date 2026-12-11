import { parseArgs } from 'node:util';
import packageJson from '../package.json' with { type: 'json' };
import { GLOBAL_PARSE_OPTIONS, runExampleCommand } from './commands/example/command.js';
import { runCompletionCommand } from './commands/completion/command.js';
import { loadRuntimeConfig } from './config/env.js';
import { CliUsageError, ConfigError, UserCancelledError } from './lib/errors.js';
import { createPrinter, type Printer } from './lib/printer.js';
import { shouldBypassPrompts, type PromptContext } from './lib/prompt.js';

function getGlobalHelpText(): string {
  return `clackcli v${packageJson.version}

Usage: clackcli <command> [options]

Commands:
  example       Run interactive or non-interactive scaffold preview
  completion    Generate shell completion script (bash, zsh, fish, powershell)

Global Options:
      --json          Output machine-readable JSON to stdout
  -y, --yes           Skip interactive prompts and accept defaults
      --no-input      Disable interactive prompts
      --verbose       Enable verbose logging to stderr
  -q, --quiet         Suppress informational logs
      --config <path> Path to local config JSON file
  -h, --help          Show help
  -v, --version       Show version
`;
}

function isParseArgsError(error: unknown): error is NodeJS.ErrnoException {
  if (!(error instanceof Error)) return false;
  const code = (error as NodeJS.ErrnoException).code;
  return (
    code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION' ||
    code === 'ERR_PARSE_ARGS_INVALID_OPTION_VALUE' ||
    code === 'ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL'
  );
}

async function main(): Promise<number> {
  process.on('SIGINT', () => {
    process.stderr.write('\nOperation cancelled.\n');
    process.exit(130);
  });

  const rawArgs = process.argv.slice(2);

  // First pass (non-strict) only to inspect command positional and global flags for printer setup.
  const preParsed = parseArgs({
    args: rawArgs,
    options: GLOBAL_PARSE_OPTIONS,
    allowPositionals: true,
    strict: false,
  });

  const command = preParsed.positionals[0];
  const jsonFlag = Boolean(preParsed.values.json);
  const quietFlag = Boolean(preParsed.values.quiet);
  const verboseFlag = Boolean(preParsed.values.verbose);
  const yesFlag = Boolean(preParsed.values.yes);
  const noInputFlag = Boolean(preParsed.values['no-input']);
  const configPath = typeof preParsed.values.config === 'string' ? preParsed.values.config : undefined;

  const printer: Printer = createPrinter({
    json: jsonFlag,
    quiet: quietFlag,
    verbose: verboseFlag,
  });

  const promptCtx: PromptContext = {
    bypass: shouldBypassPrompts({
      yes: yesFlag,
      noInput: noInputFlag,
      json: jsonFlag,
    }),
    quiet: quietFlag,
  };

  try {
    if (!command) {
      // Strict global parse to catch unknown flags like `clackcli --unknown`
      const strictGlobal = parseArgs({
        args: rawArgs,
        options: GLOBAL_PARSE_OPTIONS,
        allowPositionals: true,
        strict: true,
      });

      if (strictGlobal.values.version) {
        printer.data(packageJson.version);
        return 0;
      }

      printer.data(getGlobalHelpText());
      return 0;
    }

    const config = await loadRuntimeConfig({ configPath });

    switch (command) {
      case 'example':
        await runExampleCommand({ rawArgs, config, printer, promptCtx });
        return 0;
      case 'completion':
        await runCompletionCommand({ rawArgs, printer, promptCtx });
        return 0;
      default:
        throw new CliUsageError(`Unknown command "${command}". Run "clackcli --help" for usage.`);
    }
  } catch (error) {
    if (error instanceof UserCancelledError) {
      return error.exitCode;
    }
    if (error instanceof CliUsageError) {
      printer.error(error.message);
      return error.exitCode;
    }
    if (isParseArgsError(error)) {
      printer.error(error.message);
      return 2;
    }
    if (error instanceof ConfigError) {
      printer.error(error.message);
      return error.exitCode;
    }
    const message = error instanceof Error ? error.message : String(error);
    printer.error(message);
    return 1;
  }
}

const exitCode = await main();
process.exit(exitCode);
