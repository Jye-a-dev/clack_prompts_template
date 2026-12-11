import pc from 'picocolors';

export interface PrinterOptions {
  json: boolean;
  quiet: boolean;
  verbose: boolean;
  noColor?: boolean;
}

export interface Printer {
  readonly isJson: boolean;
  readonly isQuiet: boolean;
  readonly isVerbose: boolean;
  readonly colors: ReturnType<typeof pc.createColors>;
  data(text: string): void;
  jsonOutput(payload: unknown): void;
  info(message: string): void;
  success(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  debug(message: string): void;
}

export function isColorDisabled(explicitNoColor = false): boolean {
  if (explicitNoColor) {
    return true;
  }
  const noColorEnv = process.env.NO_COLOR;
  if (noColorEnv !== undefined && noColorEnv !== '') {
    return true;
  }
  return !process.stderr.isTTY;
}

export function createPrinter(options: PrinterOptions): Printer {
  const disableColor = isColorDisabled(options.noColor || options.json);
  const colors = pc.createColors(!disableColor);

  return {
    isJson: options.json,
    isQuiet: options.quiet,
    isVerbose: options.verbose,
    colors,
    data(text: string): void {
      process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
    },
    jsonOutput(payload: unknown): void {
      process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
    },
    info(message: string): void {
      if (options.quiet || options.json) return;
      process.stderr.write(`${colors.cyan('info')} ${message}\n`);
    },
    success(message: string): void {
      if (options.quiet || options.json) return;
      process.stderr.write(`${colors.green('success')} ${message}\n`);
    },
    warn(message: string): void {
      if (options.json) return;
      process.stderr.write(`${colors.yellow('warn')} ${message}\n`);
    },
    error(message: string): void {
      process.stderr.write(`${colors.red('error')} ${message}\n`);
    },
    debug(message: string): void {
      if (!options.verbose || options.quiet || options.json) return;
      process.stderr.write(`${colors.dim('debug')} ${message}\n`);
    },
  };
}
