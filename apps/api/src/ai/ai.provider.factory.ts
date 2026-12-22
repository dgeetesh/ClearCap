import { Injectable } from '@nestjs/common';
import { AnthropicProvider } from './anthropic.provider.js';
import type { AiProvider } from './ai.types.js';
import { OpenAiProvider } from './openai.provider.js';

@Injectable()
export class AiProviderFactory {
  constructor(
    private readonly openAiProvider: OpenAiProvider,
    private readonly anthropicProvider: AnthropicProvider,
  ) {}

  getProvider(): AiProvider {
    const requested = (process.env.AI_PROVIDER ?? '').toLowerCase();

    if (requested === 'anthropic' || requested === 'claude') {
      return this.anthropicProvider;
    }

    if (requested === 'openai') {
      return this.openAiProvider;
    }

    if (process.env.ANTHROPIC_API_KEY) {
      return this.anthropicProvider;
    }

    if (process.env.OPENAI_API_KEY) {
      return this.openAiProvider;
    }

    throw new Error('No AI provider is configured');
  }

  isConfigured(): boolean {
    const requested = (process.env.AI_PROVIDER ?? '').toLowerCase();

    if (requested === 'anthropic' || requested === 'claude') {
      return Boolean(process.env.ANTHROPIC_API_KEY);
    }

    if (requested === 'openai') {
      return Boolean(process.env.OPENAI_API_KEY);
    }

    return Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
  }
}
