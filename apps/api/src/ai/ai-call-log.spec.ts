import {
  PROMPT_VERSION,
  buildAiCallLog,
  estimateTokenCostUsd,
  logContainsSecret,
} from './ai-call-log.js';

describe('AI call logging', () => {
  it('records prompt version, tools, response time, and estimated token cost', () => {
    const log = buildAiCallLog({
      provider: 'openai',
      model: 'gpt-4o-mini',
      toolsCalled: ['calculate_borrowing_power'],
      responseTimeMs: 842,
      usage: { inputTokens: 1000, outputTokens: 200, totalTokens: 1200 },
      ok: true,
    });

    expect(log.promptVersion).toBe(PROMPT_VERSION);
    expect(log.toolsCalled).toEqual(['calculate_borrowing_power']);
    expect(log.responseTimeMs).toBe(842);
    expect(log.tokenCostUsd).toBe(0.00027);
  });

  it('estimates cost from published per-million token prices', () => {
    expect(
      estimateTokenCostUsd('gpt-4o-mini', {
        inputTokens: 1_000_000,
        outputTokens: 1_000_000,
        totalTokens: 2_000_000,
      }),
    ).toBe(0.75);
  });

  it('does not treat a safe log line as containing an API key', () => {
    const line = JSON.stringify(
      buildAiCallLog({
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        toolsCalled: [],
        responseTimeMs: 120,
        ok: true,
      }),
    );

    expect(logContainsSecret(line, ['secret-gemini-key'])).toBe(false);
    expect(logContainsSecret(`${line} secret-gemini-key`, ['secret-gemini-key'])).toBe(
      true,
    );
  });
});
