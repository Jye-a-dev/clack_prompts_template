import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const CLI_PATH = resolve(process.cwd(), 'dist/main.js');

function runCli(args: string[], envOverrides: Record<string, string | undefined> = {}) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      ...envOverrides,
    },
  });
}

describe('clackcli integration tests', () => {
  it('prints help with exitCode 0 on --help', () => {
    const res = runCli(['--help']);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Usage: clackcli <command> [options]');
    expect(res.stdout).toContain('example');
    expect(res.stdout).toContain('completion');
  });

  it('prints version with exitCode 0 on --version', () => {
    const res = runCli(['--version']);
    expect(res.status).toBe(0);
    expect(res.stdout.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it('outputs pure JSON to stdout on example --json', () => {
    const res = runCli([
      'example',
      '--name',
      'demo-app',
      '--template',
      'minimal',
      '--features',
      'logger,testing',
      '--json',
    ]);
    expect(res.status).toBe(0);
    const parsed = JSON.parse(res.stdout) as {
      ok: boolean;
      project: string;
      template: string;
      features: string[];
    };
    expect(parsed.ok).toBe(true);
    expect(parsed.project).toBe('demo-app');
    expect(parsed.template).toBe('minimal');
    expect(parsed.features).toEqual(['logger', 'testing']);
  });

  it('respects NO_COLOR=1 without ANSI escape codes', () => {
    const res = runCli(['example', '--yes', '--name', 'nocolor-app'], { NO_COLOR: '1' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('Project: nocolor-app');
    // eslint-disable-next-line no-control-regex
    expect(res.stderr).not.toMatch(/\u001b\[/);
  });

  it('generates bash completion script to stdout', () => {
    const res = runCli(['completion', 'bash']);
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('_clackcli_completions');
    expect(res.stdout).toContain('complete -F _clackcli_completions clackcli');
  });

  it('exits with code 2 on unknown flag', () => {
    const res = runCli(['--unknown-flag']);
    expect(res.status).toBe(2);
    expect(res.stderr.toLowerCase()).toContain('unknown');
  });

  it('exits with code 2 on unknown command', () => {
    const res = runCli(['nonexistent-cmd']);
    expect(res.status).toBe(2);
    expect(res.stderr).toContain('Unknown command');
  });
});
