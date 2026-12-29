import OpenAI from 'openai';
import { aiNotConfigured } from '../ai-not-configured';

let client: OpenAI | null = null;

export function deepseekClient(): OpenAI {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) aiNotConfigured('deepseek', 'DEEPSEEK_API_KEY');

  client ??= new OpenAI({
    apiKey,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
  });
  return client;
}

export const deepseekTextModel = (): string =>
  process.env.DEEPSEEK_TEXT_MODEL || 'deepseek-v4-pro';
