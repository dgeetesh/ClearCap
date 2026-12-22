import type { TokenUsage } from './ai.types.js';

export const PROMPT_VERSION = 'clearcap-broker-v2';

type PricePerMillion = {
  input: number;
  output: number;
};

const PRICE_PER_MILLION: Record<string, PricePerMillion> = {
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
  'gpt-4o': { input: 2.5, output: 10 },
  'claude-3-5-haiku-latest': { input: 0.8, output: 4 },
  'claude-3-5-haiku-20241022': { input: 0.8, output: 4 },
  'gemini-3.5-flash-lite': { input: 0.1, output: 0.4 },
  'gemini-2.5-flash-lite': { input: 0.1, output: 0.4 },
};

export type AiCallLog = {
  event: 'ai_call';
  promptVersion: string;
  provider: string;
  model: string;
  toolsCalled: string[];
  responseTimeMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  totalTokens: number | null;
  tokenCostUsd: number | null;
  ok: boolean;
};

export function estimateTokenCostUsd(
  model: string,
  usage?: TokenUsage,
): number | null {
  if (!usage) {
    return null;
  }

  const price = PRICE_PER_MILLION[model];
  if (!price) {
    return null;
  }

  return Number(
    (
      (usage.inputTokens * price.input + usage.outputTokens * price.output) /
      1_000_000
    ).toFixed(8),
  );
}

export function buildAiCallLog(input: {
  provider: string;
  model: string;
  toolsCalled: string[];
  responseTimeMs: number;
  usage?: TokenUsage;
  ok: boolean;
}): AiCallLog {
  return {
    event: 'ai_call',
    promptVersion: PROMPT_VERSION,
    provider: input.provider,
    model: input.model,
    toolsCalled: input.toolsCalled,
    responseTimeMs: input.responseTimeMs,
    inputTokens: input.usage?.inputTokens ?? null,
    outputTokens: input.usage?.outputTokens ?? null,
    totalTokens: input.usage?.totalTokens ?? null,
    tokenCostUsd: estimateTokenCostUsd(input.model, input.usage),
    ok: input.ok,
  };
}

export function logContainsSecret(logLine: string, secrets: string[]): boolean {
  return secrets.some((secret) => secret.length > 0 && logLine.includes(secret));
}
