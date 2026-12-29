export interface AiProvider {
  generateText(prompt: string): Promise<string>;
  generateJson<T = unknown>(prompt: string): Promise<T>;
  streamText(prompt: string): AsyncIterable<string>;
}

export enum AiProviderType {
  CHATGPT = 'chatgpt',
  DEEPSEEK = 'deepseek',
  CLAUDE_SDK = 'claude-sdk',
}
