import { z } from 'zod';
import { calculationInputSchema } from '../calculations/calculations.schema.js';

export const saveScenarioSchema = z.object({
  name: z
    .string({ error: 'Scenario name is required' })
    .trim()
    .min(1, { error: 'Scenario name is required' })
    .max(80, { error: 'Scenario name cannot exceed 80 characters' }),
  inputs: calculationInputSchema,
});

export const updateScenarioSchema = saveScenarioSchema;

export type SaveScenarioInput = z.infer<typeof saveScenarioSchema>;
