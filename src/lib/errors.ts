export class CliUsageError extends Error {
  public readonly exitCode = 2;

  constructor(message: string) {
    super(message);
    this.name = 'CliUsageError';
  }
}

export class ConfigError extends Error {
  public readonly exitCode = 1;

  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

export class UserCancelledError extends Error {
  public readonly exitCode = 130;

  constructor(message = 'Operation cancelled.') {
    super(message);
    this.name = 'UserCancelledError';
  }
}
