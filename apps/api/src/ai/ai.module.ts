import { Module } from '@nestjs/common';
import { CalculationsModule } from '../calculations/calculations.module.js';
import { AiProviderFactory } from './ai.provider.factory.js';
import { AnthropicProvider } from './anthropic.provider.js';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { GeminiProvider } from './gemini.provider.js';
import { OpenAiProvider } from './openai.provider.js';

@Module({
  imports: [CalculationsModule],
  controllers: [ChatController],
  providers: [
    ChatService,
    AiProviderFactory,
    OpenAiProvider,
    AnthropicProvider,
    GeminiProvider,
  ],
})
export class AiModule {}
