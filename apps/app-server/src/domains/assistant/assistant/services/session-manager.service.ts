import { Injectable, Logger } from '@nestjs/common';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import { RedisService } from 'src/infra/redis/redis.service';
import { META_TOOL_NAMES } from '../tools/meta/meta-tool.types';
import { sanitizeHistory } from '../utils/sanitize-history.util';

export type ChatMessage = ChatCompletionMessageParam;

export interface ChatSession {
  id: string;
  platformId: string;
  userId: string;
  messages: ChatMessage[];
  createdAt: number;
  lastSeen: number;
}

const SESSION_TTL_SECONDS = 60 * 60;
const MAX_HISTORY_MESSAGES = 40;

const sessionKey = (
  platformId: string,
  userId: string,
  sessionId: string,
): string => `atlas:session:${platformId}:${userId}:${sessionId}`;

@Injectable()
export class SessionManagerService {
  private readonly logger = new Logger(SessionManagerService.name);

  constructor(private readonly redis: RedisService) {}

  async load(input: {
    platformId: string;
    userId: string;
    sessionId: string;
    staticPrompt: string;
    dynamicContext: string;
  }): Promise<ChatSession> {
    const system: ChatMessage[] = [
      { role: 'system', content: input.staticPrompt },
      { role: 'system', content: input.dynamicContext },
    ];

    const existing = this.parse(
      await this.redis.get(
        sessionKey(input.platformId, input.userId, input.sessionId),
      ),
    );
    if (!existing) {
      return {
        id: input.sessionId,
        platformId: input.platformId,
        userId: input.userId,
        messages: system,
        createdAt: Date.now(),
        lastSeen: Date.now(),
      };
    }

    const tail = sanitizeHistory(
      existing.messages.filter((message) => message.role !== 'system'),
    );
    const dropped =
      existing.messages.filter((message) => message.role !== 'system').length -
      tail.length;
    if (dropped > 0)
      this.logger.warn(
        `session ${input.sessionId}: dropped ${dropped} orphan tool messages`,
      );

    return {
      ...existing,
      messages: [...system, ...tail],
      lastSeen: Date.now(),
    };
  }

  async save(session: ChatSession): Promise<void> {
    const system = session.messages.filter(
      (message) => message.role === 'system',
    );
    const tail = session.messages.filter(
      (message) => message.role !== 'system',
    );
    const kept = compactMetaReplies(
      sanitizeHistory(tail.slice(-MAX_HISTORY_MESSAGES)),
    );

    await this.redis.set(
      sessionKey(session.platformId, session.userId, session.id),
      JSON.stringify({
        ...session,
        messages: [...system, ...kept],
        lastSeen: Date.now(),
      }),
      SESSION_TTL_SECONDS,
    );
  }

  reset(platformId: string, userId: string, sessionId: string): Promise<void> {
    return this.redis.del(sessionKey(platformId, userId, sessionId));
  }

  private parse(raw: string | null): ChatSession | null {
    if (!raw) return null;
    try {
      const session = JSON.parse(raw) as ChatSession;
      return Array.isArray(session?.messages) ? session : null;
    } catch {
      return null;
    }
  }
}

const COMPACTED = JSON.stringify({
  note: 'نتيجة قديمة اتشالت من التاريخ — نادِ الأداة تاني لو محتاجها.',
});

function compactMetaReplies(messages: ChatMessage[]): ChatMessage[] {
  const disposable = new Set<string>();
  for (const message of messages) {
    if (message.role !== 'assistant') continue;
    for (const call of message.tool_calls ?? []) {
      const name = (call as { function?: { name?: string } }).function?.name;
      if (
        name === META_TOOL_NAMES.searchTools ||
        name === META_TOOL_NAMES.getFormat
      )
        disposable.add(call.id);
    }
  }

  return messages.map((message) =>
    message.role === 'tool' && disposable.has(message.tool_call_id)
      ? { ...message, content: COMPACTED }
      : message,
  );
}
