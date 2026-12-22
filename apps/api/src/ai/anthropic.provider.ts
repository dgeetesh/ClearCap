import { Injectable } from '@nestjs/common';
import type {
  AiProvider,
  ChatMessage,
  ModelTurn,
  ToolDefinition,
  ToolResult,
} from './ai.types.js';

type AnthropicBlock =
  | { type: 'text'; text: string }
  | {
      type: 'tool_use';
      id: string;
      name: string;
      input: Record<string, unknown>;
    };

@Injectable()
export class AnthropicProvider implements AiProvider {
  async complete(input: {
    system: string;
    messages: ChatMessage[];
    tools: ToolDefinition[];
    toolResults?: ToolResult[];
    continuation?: unknown;
  }): Promise<ModelTurn> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY is not set');
    }

    const messages: Record<string, unknown>[] = input.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    if (input.toolResults?.length) {
      messages.push({
        role: 'assistant',
        content: input.toolResults.map((result) => ({
          type: 'tool_use',
          id: result.id,
          name: result.name,
          input: result.arguments,
        })),
      });
      messages.push({
        role: 'user',
        content: input.toolResults.map((result) => ({
          type: 'tool_result',
          tool_use_id: result.id,
          content: JSON.stringify(result.result),
        })),
      });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? 'claude-3-5-haiku-latest',
        max_tokens: 800,
        temperature: 0.2,
        system: input.system,
        messages,
        tools: input.tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          input_schema: tool.parameters,
        })),
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      content?: AnthropicBlock[];
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const blocks = payload.content ?? [];

    return {
      text: blocks
        .filter(
          (block): block is { type: 'text'; text: string } => block.type === 'text',
        )
        .map((block) => block.text)
        .join('\n')
        .trim(),
      toolCalls: blocks
        .filter(
          (
            block,
          ): block is {
            type: 'tool_use';
            id: string;
            name: string;
            input: Record<string, unknown>;
          } => block.type === 'tool_use',
        )
        .map((block) => ({
          id: block.id,
          name: block.name,
          arguments: block.input ?? {},
        })),
      usage: toUsage(payload.usage?.input_tokens, payload.usage?.output_tokens),
    };
  }
}

function toUsage(inputTokens?: number, outputTokens?: number) {
  if (inputTokens == null && outputTokens == null) {
    return undefined;
  }

  const input = inputTokens ?? 0;
  const output = outputTokens ?? 0;
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: input + output,
  };
}
