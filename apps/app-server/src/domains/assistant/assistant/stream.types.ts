import type { ClientActionPayload } from './shared/client-action';
import { PlatformAction } from '@academyos/enums';

export type AssistantEvent =
  | { event: 'run_started'; data: { runId: string; conversationId: string } }
  | { event: 'start'; data: { sessionId: string; ts: number } }
  | {
      event: 'session_started';
      data: { conversationId: string; isNew: boolean };
    }
  | { event: 'token'; data: { content: string } }
  | { event: 'tool_call'; data: { name: string } }
  | { event: 'tool_result'; data: { name: string; ok: boolean } }
  | { event: 'client_action'; data: { id: string } & ClientActionPayload }
  | { event: 'done'; data: { ts: number; stopped?: boolean } }
  | { event: 'credits'; data: { charged: number; remaining: number | null } }
  | { event: 'error'; data: { message: string; code?: string; details?: Record<string, unknown> } }
  | { event: 'ping'; data: Record<string, never> };

export type RunLine = AssistantEvent & { seq?: number; replay?: boolean };

export const isTerminalEvent = (event: AssistantEvent['event']): boolean => event === 'done' || event === 'error';

export interface AssistantRunArgs {
  message: string;
  conversationId?: string;
  platformId: string;
  userId: string;
  access: {
    isOwner: boolean;
    actions: PlatformAction[];
    roleTitle?: string;
  };
  context?: { path?: string; title?: string };
}
