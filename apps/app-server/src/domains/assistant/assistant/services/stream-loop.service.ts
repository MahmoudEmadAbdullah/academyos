import { Injectable, Logger } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type {
  ChatCompletionAssistantMessageParam,
  ChatCompletionMessageToolCall,
} from 'openai/resources/chat/completions';
import {
  MAX_TOOL_ROUNDS,
  buildTokenLimit,
  chatModel,
  llmClient,
} from '../runtime.config';
import type { AssistantToolCallLog } from '../schemas/assistant-message.schema';
import { isClientActionResult } from '../shared/client-action';
import { isToolError } from '../shared/tool-error';
import type { ToolContext } from '../shared/tool.types';
import type { AssistantEvent } from '../stream.types';
import { META_TOOL_SCHEMAS } from '../tools/meta/meta-tool.types';
import { findDomainTool, isClientActionTool } from '../tools/registry';
import {
  SHOWN_NOTE,
  presentToolResult,
  renderToolBlock,
} from '../tools/tool-blocks';
import { estimateUsage } from '../utils/run-events.util';
import { MetaToolExecutorService } from './meta-tool-executor.service';
import type { ChatSession } from './session-manager.service';

export interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface LoopResult {
  finalText: string;
  usage: Usage[];
  toolCalls: AssistantToolCallLog[];
  aborted: boolean;
}

export interface LoopOptions {
  signal?: AbortSignal;
  usage?: Usage[];
  toolCalls?: AssistantToolCallLog[];
}

interface PendingCall {
  id: string;
  name: string;
  arguments: string;
  extra?: unknown;
}

const FALLBACK = 'عذرًا، لم أتمكّن من الوصول إلى ما طلبته. يُرجى إعادة صياغة السؤال.';

@Injectable()
export class StreamLoopService {
  private landingPage(
    tool: string | undefined,
    result: unknown,
    subdomain: string,
  ): string | null {
    const definition = tool ? findDomainTool(tool) : undefined;
    if (
      !definition?.write ||
      !definition.page ||
      !result ||
      typeof result !== 'object' ||
      isToolError(result)
    ) {
      return null;
    }
    const page =
      typeof definition.page === 'function'
        ? definition.page(result as Record<string, any>)
        : definition.page;
    return page && /^\/[\w/-]*$/.test(page)
      ? `/platform/${subdomain}${page}`
      : null;
  }
  private readonly logger = new Logger(StreamLoopService.name);

  constructor(private readonly metaToolExecutor: MetaToolExecutorService) {}

  async *execute(
    session: ChatSession,
    ctx: ToolContext,
    options: LoopOptions = {},
  ): AsyncGenerator<AssistantEvent, LoopResult, void> {
    const { signal } = options;
    const usage = options.usage ?? [];
    const toolCalls = options.toolCalls ?? [];
    let finalText = '';
    let aborted = false;
    let lastStreamed = '';
    let presented = '';

    for (let round = 1; round <= MAX_TOOL_ROUNDS; round++) {
      if (signal?.aborted) {
        aborted = true;
        break;
      }
      const promptChars = JSON.stringify(session.messages).length;
      let text = '';
      let metered = false;
      const pending = new Map<number, PendingCall>();
      const redirected = new Map<number, number>();

      try {
        const stream = await llmClient().chat.completions.create(
          {
            model: chatModel(),
            messages: session.messages,
            tools: META_TOOL_SCHEMAS,
            tool_choice: 'auto',
            stream: true,
            stream_options: { include_usage: true },
            ...buildTokenLimit(),
          },
          { signal },
        );

        for await (const chunk of stream) {
          if (chunk.usage) {
            usage.push(chunk.usage);
            metered = true;
          }

          const delta = chunk.choices?.[0]?.delta;
          if (!delta) continue;

          if (delta.content) {
            text += delta.content;
            yield { event: 'token', data: { content: delta.content } };
          }

          for (const part of delta.tool_calls ?? []) {
            let slot = part.index ?? 0;
            const current = pending.get(slot);
            if (current && part.id && current.id && part.id !== current.id) {
              slot = Math.max(...pending.keys()) + 1;
              while (pending.has(slot)) slot++;
              redirected.set(part.index ?? 0, slot);
            } else if (!part.id && redirected.has(slot)) {
              slot = redirected.get(slot)!;
            }

            const call = pending.get(slot) ?? {
              id: '',
              name: '',
              arguments: '',
            };
            if (part.id) call.id = part.id;
            const extra = (part as { extra_content?: unknown }).extra_content;
            if (extra !== undefined) call.extra = extra;
            if (part.function?.name) call.name += part.function.name;
            if (part.function?.arguments)
              call.arguments += part.function.arguments;
            pending.set(slot, call);
          }
        }
        if (signal?.aborted) {
          if (!metered) usage.push(estimateUsage(promptChars, text.length));
          aborted = true;
          break;
        }
      } catch (error) {
        if (!metered) usage.push(estimateUsage(promptChars, text.length));
        if (!signal?.aborted) throw error;
        aborted = true;
        break;
      }

      if (text) lastStreamed = text;

      const calls = [...pending.values()].filter((call) => call.name);
      if (calls.length && signal?.aborted) {
        aborted = true;
        break;
      }
      if (calls.length === 0) {
        if (text) {
          session.messages.push({ role: 'assistant', content: text });
          finalText = text;
        }
        break;
      }

      const executions = await Promise.all(
        calls.map(async (call) => {
          const args = parseArguments(call.arguments);
          const startedAt = Date.now();
          const meta = await this.metaToolExecutor.execute(
            call.name,
            args,
            ctx,
          );
          const displayName = meta.delegatedTool || call.name;
          const failed = isToolError(meta.result);

          toolCalls.push({
            name: displayName,
            args,
            durationMs: Date.now() - startedAt,
            ok: !failed,
            error: failed
              ? (meta.result as { error: { code: string } }).error.code
              : undefined,
          });
          return { call, meta, displayName };
        }),
      );

      const visible = (name: string) =>
        !isClientActionTool(name) && !this.metaToolExecutor.isMetaTool(name);

      for (const { displayName } of executions) {
        if (visible(displayName))
          yield { event: 'tool_call', data: { name: displayName } };
      }

      const assistantMessage: ChatCompletionAssistantMessageParam = {
        role: 'assistant',
        content: text || null,
        tool_calls: calls.map((call): ChatCompletionMessageToolCall => ({
          id: call.id,
          type: 'function',
          function: { name: call.name, arguments: call.arguments || '{}' },
          ...(call.extra !== undefined ? { extra_content: call.extra } : {}),
        })),
      };
      session.messages.push(assistantMessage);

      for (const { call, meta, displayName } of executions) {
        let forModel: unknown = meta.result;

        if (isClientActionResult(meta.result)) {
          yield {
            event: 'client_action',
            data: {
              id: `act_${randomBytes(8).toString('hex')}`,
              ...meta.result.__clientAction,
            },
          };
          forModel = meta.result.forModel;
        }

        const block = meta.delegatedTool
          ? presentToolResult(meta.delegatedTool, forModel)
          : null;
        if (block) {
          const rendered = renderToolBlock(block);
          presented += rendered;
          yield { event: 'token', data: { content: rendered } };
          forModel = {
            _ui: SHOWN_NOTE,
            ...(forModel as Record<string, unknown>),
          };
        }

        const landing = this.landingPage(
          meta.delegatedTool,
          forModel,
          ctx.subdomain,
        );
        if (landing) {
          yield {
            event: 'client_action',
            data: {
              id: `act_${randomBytes(8).toString('hex')}`,
              name: 'navigate',
              args: { to: landing },
            },
          };
          forModel = {
            ...(forModel as Record<string, unknown>),
            _navigated: landing,
          };
        }

        session.messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: serialize(forModel),
        });

        if (visible(displayName)) {
          yield {
            event: 'tool_result',
            data: { name: displayName, ok: !isToolError(forModel) },
          };
        }
      }
    }

    if (aborted) return { finalText: '', usage, toolCalls, aborted };

    if (!finalText) {
      if (lastStreamed) {
        this.logger.log(
          `rounds exhausted — reusing last streamed text (len=${lastStreamed.length})`,
        );
        finalText = lastStreamed;
      } else {
        finalText = yield* this.forceSummary(session, usage, signal);
        if (signal?.aborted)
          return { finalText: '', usage, toolCalls, aborted: true };
      }
    }

    return {
      finalText: presented + finalText,
      usage,
      toolCalls,
      aborted: false,
    };
  }

  private async *forceSummary(
    session: ChatSession,
    usage: Usage[],
    signal?: AbortSignal,
  ): AsyncGenerator<AssistantEvent, string, void> {
    this.logger.log('rounds exhausted with no text — forcing a summary');

    session.messages.push({
      role: 'system',
      content:
        'إنت استعملت كل جولات الأدوات المسموحة. ممنوع تنادي أي أداة تاني. اكتب دلوقتي الردّ النهائي للمستخدم بالعربي في جملة أو اتنين. البيانات اللي الأدوات جابتها اتعرضت له في كروت فعلًا — ماتعيدهاش. اعتذر بس لو كل الأدوات رجّعت أخطاء.',
    });

    const promptChars = JSON.stringify(session.messages).length;
    let text = '';
    let metered = false;
    try {
      const stream = await llmClient().chat.completions.create(
        {
          model: chatModel(),
          messages: session.messages,
          stream: true,
          stream_options: { include_usage: true },
          ...buildTokenLimit(),
        },
        { signal },
      );
      for await (const chunk of stream) {
        if (chunk.usage) {
          usage.push(chunk.usage);
          metered = true;
        }
        const content = chunk.choices?.[0]?.delta?.content;
        if (!content) continue;
        text += content;
        yield { event: 'token', data: { content } };
      }
      if (signal?.aborted && !metered)
        usage.push(estimateUsage(promptChars, text.length));
    } catch (error) {
      if (!metered) usage.push(estimateUsage(promptChars, text.length));
      if (!signal?.aborted) throw error;
    } finally {
      session.messages.pop();
    }
    if (signal?.aborted) return text;

    if (!text) {
      text = FALLBACK;
      yield { event: 'token', data: { content: text } };
    }
    session.messages.push({ role: 'assistant', content: text });
    return text;
  }
}

function parseArguments(raw: string): Record<string, unknown> {
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function serialize(value: unknown): string {
  try {
    return JSON.stringify(value) ?? 'null';
  } catch {
    return JSON.stringify({
      error: { code: 'serialization_failed', message: 'تعذّر تجهيز النتيجة' },
    });
  }
}
