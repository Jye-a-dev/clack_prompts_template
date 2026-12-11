import { parseArgs } from 'node:util';
import { CliUsageError } from '../../lib/errors.js';
import type { Printer } from '../../lib/printer.js';
import { promptSelect, type PromptContext } from '../../lib/prompt.js';
import { GLOBAL_PARSE_OPTIONS } from '../example/command.js';
import {
  SUPPORTED_SHELLS,
  SupportedShellSchema,
  type SupportedShell,
} from './schemas.js';
import { generateCompletionScript } from './services.js';

export function getCompletionHelpText(): string {
  return `Usage: clackcli completion <shell>

Generate shell completion script for clackcli.

Supported shells:
  bash | zsh | fish | powershell

Examples:
  clackcli completion bash > ~/.local/share/bash-completion/completions/clackcli
  clackcli completion powershell | Out-String | Invoke-Expression
`;
}

export async function runCompletionCommand(params: {
  rawArgs: string[];
  printer: Printer;
  promptCtx: PromptContext;
}): Promise<void> {
  const { rawArgs, printer, promptCtx } = params;

  const { values, positionals } = parseArgs({
    args: rawArgs,
    options: GLOBAL_PARSE_OPTIONS,
    allowPositionals: true,
    strict: true,
  });

  if (values.help) {
    printer.data(getCompletionHelpText());
    return;
  }

  const shellArg = positionals[1];
  let shell: SupportedShell;

  if (shellArg !== undefined) {
    const parsed = SupportedShellSchema.safeParse(shellArg);
    if (!parsed.success) {
      throw new CliUsageError(
        `Unsupported shell "${shellArg}". Expected one of: ${SUPPORTED_SHELLS.join(', ')}`,
      );
    }
    shell = parsed.data;
  } else if (promptCtx.bypass) {
    throw new CliUsageError(
      `Missing shell argument. Usage: clackcli completion <${SUPPORTED_SHELLS.join('|')}>`,
    );
  } else {
    shell = await promptSelect<SupportedShell>({
      message: 'Select shell for completion script',
      options: SUPPORTED_SHELLS.map((s) => ({ value: s, label: s })),
      initialValue: 'bash',
      ctx: promptCtx,
    });
  }

  const script = generateCompletionScript(shell);
  if (printer.isJson) {
    printer.jsonOutput({ shell, script });
    return;
  }

  printer.data(script);
}
