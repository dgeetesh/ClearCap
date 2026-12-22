import { AiProviderFactory } from './ai.provider.factory.js';
import type { AnthropicProvider } from './anthropic.provider.js';
import type { GeminiProvider } from './gemini.provider.js';
import type { OpenAiProvider } from './openai.provider.js';

describe('AiProviderFactory', () => {
  const original = {
    AI_PROVIDER: process.env.AI_PROVIDER,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GOOGLE_API_KEY: process.env.GOOGLE_API_KEY,
  };

  const openAiProvider = { complete: async () => ({ text: '', toolCalls: [] }) };
  const anthropicProvider = {
    complete: async () => ({ text: '', toolCalls: [] }),
  };
  const geminiProvider = { complete: async () => ({ text: '', toolCalls: [] }) };

  const factory = new AiProviderFactory(
    openAiProvider as OpenAiProvider,
    anthropicProvider as AnthropicProvider,
    geminiProvider as GeminiProvider,
  );

  afterEach(() => {
    restoreEnv('AI_PROVIDER', original.AI_PROVIDER);
    restoreEnv('OPENAI_API_KEY', original.OPENAI_API_KEY);
    restoreEnv('ANTHROPIC_API_KEY', original.ANTHROPIC_API_KEY);
    restoreEnv('GEMINI_API_KEY', original.GEMINI_API_KEY);
    restoreEnv('GOOGLE_API_KEY', original.GOOGLE_API_KEY);
  });

  it('selects Gemini when AI_PROVIDER=gemini and a key is set', () => {
    process.env.AI_PROVIDER = 'gemini';
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;

    expect(factory.isConfigured()).toBe(true);
    expect(factory.getProvider()).toBe(geminiProvider);
  });

  it('keeps OpenAI and Claude selectable without changing chat code', () => {
    process.env.AI_PROVIDER = 'claude';
    process.env.ANTHROPIC_API_KEY = 'test-anthropic-key';
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;

    expect(factory.getProvider()).toBe(anthropicProvider);

    process.env.AI_PROVIDER = 'openai';
    process.env.OPENAI_API_KEY = 'test-openai-key';

    expect(factory.getProvider()).toBe(openAiProvider);
  });

  it('reports chat as unconfigured when the selected provider has no key', () => {
    process.env.AI_PROVIDER = 'gemini';
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    process.env.OPENAI_API_KEY = 'test-openai-key';

    expect(factory.isConfigured()).toBe(false);
  });
});

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name];
    return;
  }

  process.env[name] = value;
}
