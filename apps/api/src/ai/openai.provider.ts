import { Injectable } from '@nestjs/common';
import type {
  AiProvider,
  ChatMessage,
  ModelTurn,
  ToolDefinition,
  ToolResult,
} from './ai.types.js';

type OpenAiToolCall = {
  id: string;
  function: { name: string; arguments: string };
};

@Injectable()
export class OpenAiProvider implements AiProvider {
  async complete(input: {
    system: string;
    messages: ChatMessage[];
    tools: ToolDefinition[];
    toolResults?: ToolResult[];
    continuation?: unknown;
  }): Promise<ModelTurn> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    const messages: Record<string, unknown>[] = [
      { role: 'system', content: input.system },
      ...input.messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    ];

    if (input.toolResults?.length) {
      messages.push({
        role: 'assistant',
        content: null,
        tool_calls: input.toolResults.map((result) => ({
          id: result.id,
          type: 'function',
          function: {
            name: result.name,
            arguments: JSON.stringify(result.arguments),
          },
        })),
      });

      for (const result of input.toolResults) {
        messages.push({
          role: 'tool',
          tool_call_id: result.id,
          content: JSON.stringify(result.result),
        });
      }
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        temperature: 0.2,
        max_tokens: 500,
        messages,
        tools: input.tools.map((tool) => ({
          type: 'function',
          function: {
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters,
          },
        })),
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      choices?: {
        message?: { content?: string | null; tool_calls?: OpenAiToolCall[] };
      }[];
      usage?: {
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
      };
    };
    const message = payload.choices?.[0]?.message;

    return {
      text: message?.content?.trim() ?? '',
      toolCalls: (message?.tool_calls ?? []).map((call) => ({
        id: call.id,
        name: call.function.name,
        arguments: parseArgs(call.function.arguments),
      })),
      usage: toUsage(
        payload.usage?.prompt_tokens,
        payload.usage?.completion_tokens,
        payload.usage?.total_tokens,
      ),
    };
  }
}

function parseArgs(raw: string): Record<string, unknown> {
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function toUsage(
  inputTokens?: number,
  outputTokens?: number,
  totalTokens?: number,
) {
  if (inputTokens == null && outputTokens == null && totalTokens == null) {
    return undefined;
  }

  const input = inputTokens ?? 0;
  const output = outputTokens ?? 0;
  return {
    inputTokens: input,
    outputTokens: output,
    totalTokens: totalTokens ?? input + output,
  };
}
