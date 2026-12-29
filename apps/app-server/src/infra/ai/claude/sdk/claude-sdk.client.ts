import { tmpdir } from 'os';
import type { Options, SDKMessage } from '@anthropic-ai/claude-agent-sdk';

export const claudeSdkModel = (): string =>
  process.env.CLAUDE_SDK_MODEL || 'claude-sonnet-5-5';

export interface ClaudeSdkRunOptions {
  model?: string;
  system?: string;
  partialMessages?: boolean;
  abortController?: AbortController;
}

type AgentSdk = typeof import('@anthropic-ai/claude-agent-sdk');
let sdk: Promise<AgentSdk> | null = null;

function loadSdk(): Promise<AgentSdk> {
  sdk ??= new Function('specifier', 'return import(specifier)')(
    '@anthropic-ai/claude-agent-sdk',
  ) as Promise<AgentSdk>;
  return sdk;
}

export async function* runClaudeSdk(
  prompt: string,
  opts: ClaudeSdkRunOptions = {},
): AsyncGenerator<SDKMessage, void> {
  const { query } = await loadSdk();

  const options: Options = {
    model: opts.model ?? claudeSdkModel(),
    allowedTools: [],
    settingSources: [],
    maxTurns: 1,
    cwd: tmpdir(),
    includePartialMessages: opts.partialMessages ?? false,
    ...(opts.system ? { systemPrompt: opts.system } : {}),
    ...(opts.abortController ? { abortController: opts.abortController } : {}),
  };

  for await (const message of query({ prompt, options })) {
    yield message;
  }
}

export async function runClaudeSdkText(
  prompt: string,
  opts: ClaudeSdkRunOptions = {},
): Promise<string> {
  let assistantText = '';

  for await (const message of runClaudeSdk(prompt, opts)) {
    if (message.type === 'assistant') {
      for (const block of message.message.content) {
        if (block.type === 'text') assistantText += block.text;
      }
      continue;
    }

    if (message.type === 'result') {
      if (message.subtype === 'success') return message.result;
      throw new Error(
        `Claude SDK run failed (${message.subtype}). ` +
          'Check that the Claude Code CLI is installed and logged in.',
      );
    }
  }

  return assistantText;
}
