import OpenAI from 'openai';
import { aiNotConfigured } from '../ai-not-configured';

let client: OpenAI | null = null;

export function chatGptClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) aiNotConfigured('chatgpt', 'OPENAI_API_KEY');

  client ??= new OpenAI({ apiKey });
  return client;
}

export const chatGptTextModel = (): string =>
  process.env.OPENAI_TEXT_MODEL || 'gpt-5-mini';
