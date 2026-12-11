import { z } from 'zod';

export const ExampleTemplateSchema = z.enum(['minimal', 'standard', 'full']);
export type ExampleTemplate = z.infer<typeof ExampleTemplateSchema>;

export const ExampleFeatureSchema = z.enum(['logger', 'testing', 'docker', 'ci']);
export type ExampleFeature = z.infer<typeof ExampleFeatureSchema>;

export const ExampleInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name must not be empty')
    .regex(/^[a-zA-Z0-9._-]+$/, 'Project name must be alphanumeric with . _ -'),
  template: ExampleTemplateSchema.default('standard'),
  features: z.array(ExampleFeatureSchema).default(['logger', 'testing']),
  confirmed: z.boolean().default(true),
});

export type ExampleInput = z.infer<typeof ExampleInputSchema>;

export interface ExampleResult {
  ok: true;
  command: 'example';
  project: string;
  template: ExampleTemplate;
  features: ExampleFeature[];
  confirmed: boolean;
  environment: {
    appEnv: string;
    logLevel: string;
    apiBaseUrl: string;
    configSource: string | null;
  };
  filesPlanned: string[];
  timestamp: string;
}
