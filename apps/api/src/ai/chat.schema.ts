import { z } from 'zod';
import { calculationInputSchema } from '../calculations/calculations.schema.js';

export const chatRequestSchema = z.object({
  message: z
    .string({ error: 'A question is required' })
    .trim()
    .min(1, { error: 'A question is required' })
    .max(1000, { error: 'Question cannot exceed 1000 characters' }),
  scenario: calculationInputSchema,
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .max(12)
    .optional()
    .default([]),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
