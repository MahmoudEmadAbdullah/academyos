import { ATLAS_RUN_IDEMPOTENCY_KEY_PATTERN, ATLAS_RUN_LEASE_SEC } from 'src/shared/constants';
import { AssistantMessageStatus } from '@academyos/enums';

export type RunStatus = 'running' | 'done' | 'stopped' | 'failed' | 'lost';

export interface RunMeta {
  runId: string;
  platform: string;
  user: string;
  conversation: string;
  state: RunStatus;
  startedAt: number;
  heartbeatAt: number;
  lastSeq: number;
  followers: number;
  finishedAt?: number;
}

export function runState(
  meta: Pick<RunMeta, 'state' | 'heartbeatAt'>,
  now: number,
): RunStatus {
  if (meta.state !== 'running') return meta.state;
  return now - meta.heartbeatAt > ATLAS_RUN_LEASE_SEC * 1000
    ? 'lost'
    : 'running';
}

export const messageStatusOf = (state: RunStatus): AssistantMessageStatus =>
  state === 'done'
    ? AssistantMessageStatus.COMPLETE
    : state === 'stopped'
      ? AssistantMessageStatus.STOPPED
      : AssistantMessageStatus.FAILED;

export function parseAfter(raw: unknown): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const parsed =
    typeof value === 'string' && /^\d{1,9}$/.test(value.trim())
      ? Number(value.trim())
      : 0;
  return Number.isSafeInteger(parsed) ? parsed : 0;
}

export function parseIdempotencyKey(raw: unknown): string | null {
  const value = (Array.isArray(raw) ? raw[0] : raw) as unknown;
  if (typeof value !== 'string') return null;
  const key = value.trim();
  return ATLAS_RUN_IDEMPOTENCY_KEY_PATTERN.test(key) ? key : null;
}

export function estimateUsage(promptChars: number, completionChars: number) {
  const prompt_tokens = Math.ceil(Math.max(0, promptChars) / 3);
  const completion_tokens = Math.ceil(Math.max(0, completionChars) / 3);
  return {
    prompt_tokens,
    completion_tokens,
    total_tokens: prompt_tokens + completion_tokens,
  };
}

export const hasConfirmCard = (text: string): boolean =>
  /`{3}action_confirm\b/.test(text);

export function shouldNotifyReply(
  state: RunStatus,
  followers: number,
): boolean {
  return state === 'done' && followers <= 0;
}
