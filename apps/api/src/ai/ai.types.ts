export type ChatRole = 'user' | 'assistant';

export type ChatMessage = {
  role: ChatRole;
  content: string;
};

export type ToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type ModelTurn = {
  text: string;
  toolCalls: ToolCall[];
  continuation?: unknown;
  usage?: TokenUsage;
};

export type ToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type ToolResult = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  result: unknown;
};

export interface AiProvider {
  complete(input: {
    system: string;
    messages: ChatMessage[];
    tools: ToolDefinition[];
    toolResults?: ToolResult[];
    continuation?: unknown;
  }): Promise<ModelTurn>;
}
