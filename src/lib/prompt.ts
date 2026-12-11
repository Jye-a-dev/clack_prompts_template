import * as clack from '@clack/prompts';
import type { Option } from '@clack/prompts';
import { UserCancelledError } from './errors.js';

export interface PromptContext {
  bypass: boolean;
  quiet: boolean;
}

export function shouldBypassPrompts(flags: {
  yes: boolean;
  noInput: boolean;
  json: boolean;
}): boolean {
  if (flags.yes || flags.noInput || flags.json) {
    return true;
  }
  if (process.env.CI === 'true' || process.env.CI === '1') {
    return true;
  }
  return !process.stdin.isTTY;
}

export function guardCancel<T>(value: T | symbol): T {
  if (clack.isCancel(value)) {
    clack.cancel('Operation cancelled.', { output: process.stderr });
    throw new UserCancelledError();
  }
  return value as T;
}

export function promptIntro(title: string, ctx: PromptContext): void {
  if (ctx.bypass || ctx.quiet) return;
  clack.intro(title, { output: process.stderr });
}

export function promptOutro(message: string, ctx: PromptContext): void {
  if (ctx.bypass || ctx.quiet) return;
  clack.outro(message, { output: process.stderr });
}

export async function promptText(opts: {
  message: string;
  placeholder?: string;
  defaultValue: string;
  validate?: (value: string | undefined) => string | Error | undefined;
  ctx: PromptContext;
}): Promise<string> {
  if (opts.ctx.bypass) {
    return opts.defaultValue;
  }
  const result = await clack.text({
    message: opts.message,
    placeholder: opts.placeholder,
    defaultValue: opts.defaultValue,
    validate: opts.validate,
    output: process.stderr,
  });
  return guardCancel<string>(result);
}

export async function promptSelect<Value extends string>(opts: {
  message: string;
  options: Option<Value>[];
  initialValue: Value;
  ctx: PromptContext;
}): Promise<Value> {
  if (opts.ctx.bypass) {
    return opts.initialValue;
  }
  const result = await clack.select<Value>({
    message: opts.message,
    options: opts.options,
    initialValue: opts.initialValue,
    output: process.stderr,
  });
  return guardCancel<Value>(result);
}

export async function promptMultiselect<Value extends string>(opts: {
  message: string;
  options: Option<Value>[];
  initialValues: Value[];
  required?: boolean;
  ctx: PromptContext;
}): Promise<Value[]> {
  if (opts.ctx.bypass) {
    return opts.initialValues;
  }
  const result = await clack.multiselect<Value>({
    message: opts.message,
    options: opts.options,
    initialValues: opts.initialValues,
    required: opts.required,
    output: process.stderr,
  });
  return guardCancel<Value[]>(result);
}

export async function promptConfirm(opts: {
  message: string;
  initialValue: boolean;
  ctx: PromptContext;
}): Promise<boolean> {
  if (opts.ctx.bypass) {
    return opts.initialValue;
  }
  const result = await clack.confirm({
    message: opts.message,
    initialValue: opts.initialValue,
    output: process.stderr,
  });
  return guardCancel<boolean>(result);
}

export const promptLog = {
  info(message: string, ctx: PromptContext): void {
    if (ctx.quiet || ctx.bypass) return;
    clack.log.info(message, { output: process.stderr });
  },
  success(message: string, ctx: PromptContext): void {
    if (ctx.quiet || ctx.bypass) return;
    clack.log.success(message, { output: process.stderr });
  },
  warn(message: string, ctx: PromptContext): void {
    if (ctx.bypass) return;
    clack.log.warn(message, { output: process.stderr });
  },
  error(message: string): void {
    clack.log.error(message, { output: process.stderr });
  },
};

export function createSpinner(ctx: PromptContext) {
  const s = clack.spinner({ output: process.stderr });
  return {
    start(msg?: string): void {
      if (ctx.bypass || ctx.quiet) return;
      s.start(msg);
    },
    stop(msg?: string): void {
      if (ctx.bypass || ctx.quiet) return;
      s.stop(msg);
    },
    error(msg?: string): void {
      if (ctx.bypass || ctx.quiet) return;
      s.error(msg);
    },
  };
}
