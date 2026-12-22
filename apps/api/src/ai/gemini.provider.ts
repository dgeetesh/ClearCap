import { Injectable } from '@nestjs/common';
import type {
  AiProvider,
  ChatMessage,
  ModelTurn,
  ToolCall,
  ToolDefinition,
  ToolResult,
} from './ai.types.js';

type GeminiPart = {
  text?: string;
  thought?: boolean;
  thoughtSignature?: string;
  functionCall?: {
    id?: string;
    name: string;
    args?: Record<string, unknown>;
  };
};

type GeminiContinuation = {
  modelParts: GeminiPart[];
};

@Injectable()
export class GeminiProvider implements AiProvider {
  async complete(input: {
    system: string;
    messages: ChatMessage[];
    tools: ToolDefinition[];
    toolResults?: ToolResult[];
    continuation?: unknown;
  }): Promise<ModelTurn> {
    const apiKey = geminiApiKey();
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not set');
    }

    const contents: Record<string, unknown>[] = input.messages.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));

    if (input.toolResults?.length) {
      const continuation = asContinuation(input.continuation);
      contents.push({
        role: 'model',
        parts:
          continuation?.modelParts ??
          input.toolResults.map((result) => ({
            functionCall: {
              id: result.id,
              name: result.name,
              args: result.arguments,
            },
          })),
      });
      contents.push({
        role: 'user',
        parts: input.toolResults.map((result) => ({
          functionResponse: {
            id: result.id,
            name: result.name,
            response: asResponseObject(result.result),
          },
        })),
      });
    }

    const model = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite';
    const response = await generateGeminiContent(apiKey, model, {
      systemInstruction: { parts: [{ text: input.system }] },
      contents,
      tools: [
        {
          functionDeclarations: input.tools.map((tool) => ({
            name: tool.name,
            description: tool.description,
            parametersJsonSchema: tool.parameters,
          })),
        },
      ],
      generationConfig: {
        maxOutputTokens: 512,
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
      },
    });

    if (!response.ok) {
      throw new Error(`Gemini request failed with status ${response.status}`);
    }

    const payload = (await response.json()) as {
      candidates?: { content?: { parts?: GeminiPart[] } }[];
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };
    const parts = payload.candidates?.[0]?.content?.parts ?? [];
    const modelParts = parts.map((part, index) => withCallId(part, index));
    const toolCalls = modelParts.flatMap((part, index) => toToolCall(part, index));

    return {
      text: modelParts
        .filter((part) => part.text && !part.thought)
        .map((part) => part.text)
        .join('\n')
        .trim(),
      toolCalls,
      continuation: { modelParts } satisfies GeminiContinuation,
      usage: toUsage(
        payload.usageMetadata?.promptTokenCount,
        payload.usageMetadata?.candidatesTokenCount,
        payload.usageMetadata?.totalTokenCount,
      ),
    };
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

export function geminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
}

function withCallId(part: GeminiPart, index: number): GeminiPart {
  if (!part.functionCall?.name) {
    return part;
  }

  return {
    ...part,
    functionCall: {
      ...part.functionCall,
      id: part.functionCall.id || `gemini-call-${index + 1}`,
    },
  };
}

function toToolCall(part: GeminiPart, index: number): ToolCall[] {
  if (!part.functionCall?.name) {
    return [];
  }

  return [
    {
      id: part.functionCall.id || `gemini-call-${index + 1}`,
      name: part.functionCall.name,
      arguments: part.functionCall.args ?? {},
    },
  ];
}

function asContinuation(value: unknown): GeminiContinuation | undefined {
  if (
    value &&
    typeof value === 'object' &&
    'modelParts' in value &&
    Array.isArray((value as GeminiContinuation).modelParts)
  ) {
    return value as GeminiContinuation;
  }

  return undefined;
}

function asResponseObject(result: unknown): Record<string, unknown> {
  if (result && typeof result === 'object' && !Array.isArray(result)) {
    return result as Record<string, unknown>;
  }

  return { result };
}

async function generateGeminiContent(
  apiKey: string,
  model: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const request = () =>
    fetch(url, {
      method: 'POST',
      headers: {
        'x-goog-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

  const first = await request();
  if (first.ok || (first.status !== 429 && first.status !== 503)) {
    return first;
  }

  await new Promise((resolve) => setTimeout(resolve, 400));
  return request();
}
