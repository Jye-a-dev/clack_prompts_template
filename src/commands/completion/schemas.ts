import { z } from 'zod';

export const SupportedShellSchema = z.enum(['bash', 'zsh', 'fish', 'powershell']);

export type SupportedShell = z.infer<typeof SupportedShellSchema>;

export const SUPPORTED_SHELLS: readonly SupportedShell[] = [
  'bash',
  'zsh',
  'fish',
  'powershell',
];
