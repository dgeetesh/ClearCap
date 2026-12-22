import { Injectable } from '@nestjs/common';
import { AnthropicProvider } from './anthropic.provider.js';
import type { AiProvider } from './ai.types.js';
import { GeminiProvider, geminiApiKey } from './gemini.provider.js';
import { OpenAiProvider } from './openai.provider.js';

export type AiProviderName = 'openai' | 'anthropic' | 'gemini';

const PROVIDER_ALIASES: Record<string, AiProviderName> = {
  openai: 'openai',
  anthropic: 'anthropic',
  claude: 'anthropic',
  gemini: 'gemini',
  google: 'gemini',
};

@Injectable()
export class AiProviderFactory {
  constructor(
    private readonly openAiProvider: OpenAiProvider,
    private readonly anthropicProvider: AnthropicProvider,
    private readonly geminiProvider: GeminiProvider,
  ) {}

  getProvider(): AiProvider {
    const name = this.resolveName();
    if (!this.hasKey(name)) {
      throw new Error(`No API key is set for the ${name} provider`);
    }

    return this.providers()[name];
  }

  getProviderName(): AiProviderName {
    return this.resolveName();
  }

  getModelName(): string {
    const name = this.resolveName();
    if (name === 'openai') {
      return process.env.OPENAI_MODEL ?? 'gpt-4o-mini';
    }
    if (name === 'anthropic') {
      return process.env.ANTHROPIC_MODEL ?? 'claude-3-5-haiku-latest';
    }
    return process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
  }

  isConfigured(): boolean {
    try {
      return this.hasKey(this.resolveName());
    } catch {
      return false;
    }
  }

  private resolveName(): AiProviderName {
    const requested = (process.env.AI_PROVIDER ?? '').trim().toLowerCase();
    if (requested) {
      const name = PROVIDER_ALIASES[requested];
      if (!name) {
        throw new Error(
          'AI_PROVIDER must be openai, anthropic, claude, gemini, or google',
        );
      }
      return name;
    }

    if (process.env.OPENAI_API_KEY) {
      return 'openai';
    }
    if (process.env.ANTHROPIC_API_KEY) {
      return 'anthropic';
    }
    if (geminiApiKey()) {
      return 'gemini';
    }

    throw new Error('No AI provider is configured');
  }

  private hasKey(name: AiProviderName): boolean {
    if (name === 'openai') {
      return Boolean(process.env.OPENAI_API_KEY);
    }
    if (name === 'anthropic') {
      return Boolean(process.env.ANTHROPIC_API_KEY);
    }
    return Boolean(geminiApiKey());
  }

  private providers(): Record<AiProviderName, AiProvider> {
    return {
      openai: this.openAiProvider,
      anthropic: this.anthropicProvider,
      gemini: this.geminiProvider,
    };
  }
}
