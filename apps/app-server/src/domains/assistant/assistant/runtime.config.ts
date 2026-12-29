import type OpenAI from 'openai';
import { chatGptClient } from 'src/infra/ai/chatgpt/chatgpt.client';
import { deepseekClient } from 'src/infra/ai/deepseek/deepseek.client';

type Provider = 'deepseek' | 'chatgpt';

const provider = (): Provider =>
  process.env.ATLAS_PROVIDER === 'chatgpt' ? 'chatgpt' : 'deepseek';

export const llmClient = (): OpenAI =>
  provider() === 'chatgpt' ? chatGptClient() : deepseekClient();

const DEFAULT_MODEL: Record<Provider, string> = {
  deepseek: 'deepseek-v4-pro',
  chatgpt: 'gpt-5-mini',
};

export const chatModel = (): string =>
  process.env.ATLAS_CHAT_MODEL || DEFAULT_MODEL[provider()];

const positiveInt = (raw: string | undefined, fallback: number): number => {
  const value = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

export function buildTokenLimit(): Record<string, number> {
  const max = positiveInt(process.env.ATLAS_MAX_TOKENS, 2000);
  return provider() === 'chatgpt'
    ? { max_completion_tokens: max }
    : { max_tokens: max };
}

export const MAX_TOOL_ROUNDS = 10;

export const toolTimeoutMs = (): number =>
  positiveInt(process.env.ATLAS_TOOL_TIMEOUT_MS, 15_000);

export const runMaxMs = (): number => positiveInt(process.env.ATLAS_RUN_MAX_MS, 5 * 60_000);

export const maxActiveRuns = (): number => positiveInt(process.env.ATLAS_MAX_ACTIVE_RUNS, 50);

export const CONFIRM_PREFIX = 'أكّد التغيير:';

export const scopeCheckEnabled = (): boolean =>
  process.env.ATLAS_SCOPE_CHECK === 'on';
