import { HttpException, Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  CheckEntitlementService,
  MeterQuotaService,
  ResolvePlatformBillingService,
} from 'src/domains/billing/entitlements/services';
import type { ResolvedBilling } from 'src/domains/billing/entitlements/utils/resolve-entitlements.util';
import { ATLAS_BLOCKED, tokensToCredits } from 'src/shared/constants';
import {
  ATLAS_STATIC_PROMPT,
  buildDynamicContext,
} from '../prompts/system-prompt';
import {
  CONFIRM_PREFIX,
  chatModel,
  scopeCheckEnabled,
} from '../runtime.config';
import type { AssistantConversationDocument } from '../schemas/assistant-conversation.schema';
import type { AssistantToolCallLog } from '../schemas/assistant-message.schema';
import type { ToolContext } from '../shared/tool.types';
import type { AssistantEvent, AssistantRunArgs } from '../stream.types';
import { BuildToolServicesService } from './build-tool-services.service';
import { CheckAssistantBanService } from './check-assistant-ban.service';
import { CheckScopeService, outOfScopeReply } from './check-scope.service';
import { ConversationPersistenceService } from './conversation-persistence.service';
import { LoadPlatformContextService } from './load-platform-context.service';
import {
  type ChatSession,
  SessionManagerService,
} from './session-manager.service';
import { StreamLoopService, type Usage } from './stream-loop.service';
import { AssistantMessageStatus, AtlasRunErrorCode } from '@academyos/enums';

const sum = (usage: Usage[]): Usage =>
  usage.reduce(
    (total, row) => ({
      prompt_tokens: total.prompt_tokens + (row.prompt_tokens ?? 0),
      completion_tokens: total.completion_tokens + (row.completion_tokens ?? 0),
      total_tokens: total.total_tokens + (row.total_tokens ?? 0),
    }),
    { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  );

export interface PreparedTurn {
  args: AssistantRunArgs;
  billing: ResolvedBilling;
  conversation: AssistantConversationDocument;
  isNew: boolean;
}

export type RunAbortReason = 'stop' | 'timeout' | 'shutdown';

@Injectable()
export class RunAssistantService {
  private readonly logger = new Logger(RunAssistantService.name);

  constructor(
    private readonly sessions: SessionManagerService,
    private readonly persistence: ConversationPersistenceService,
    private readonly loadPlatformContextService: LoadPlatformContextService,
    private readonly buildToolServicesService: BuildToolServicesService,
    private readonly streamLoopService: StreamLoopService,
    private readonly checkScopeService: CheckScopeService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
    private readonly checkEntitlementService: CheckEntitlementService,
    private readonly meterQuotaService: MeterQuotaService,
    private readonly checkAssistantBanService: CheckAssistantBanService,
  ) {}

  async prepare(
    args: AssistantRunArgs,
  ): Promise<
    { ok: true; turn: PreparedTurn } | { ok: false; event: AssistantEvent }
  > {
    const { platformId, userId } = args;

    if (await this.checkAssistantBanService.execute(platformId, userId)) {
      return {
        ok: false,
        event: {
          event: 'error',
          data: {
            code: ATLAS_BLOCKED,
            message:
              'تم إيقاف استخدام أطلس لهذا الحساب. يُرجى التواصل مع الدعم.',
          },
        },
      };
    }

    const billing = await this.resolvePlatformBillingService.execute({
      _id: platformId,
    });
    try {
      this.checkEntitlementService.assertActive(billing);
      await this.meterQuotaService.assertAvailable(
        platformId,
        billing,
        'atlas_credits',
      );
      const { conversation, isNew } = await this.persistence.resolveOrCreate(
        platformId,
        userId,
        args.conversationId,
      );
      return { ok: true, turn: { args, billing, conversation, isNew } };
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      return {
        ok: false,
        event: { event: 'error', data: describeFailure(error) },
      };
    }
  }

  async *execute(
    turn: PreparedTurn,
    signal: AbortSignal,
  ): AsyncGenerator<AssistantEvent, void, void> {
    const { args, billing, conversation, isNew } = turn;
    const { message, platformId, userId, access } = args;
    const sessionId = String(conversation._id);

    const usage: Usage[] = [];
    const toolCalls: AssistantToolCallLog[] = [];
    let streamed = '';
    let finalText = '';
    let session: ChatSession | null = null;
    let fallbackTitle: string | null = null;
    let questionSaved = false;
    let failure: unknown = null;

    try {
      fallbackTitle = await this.persistence.recordUserMessage(
        conversation,
        message,
      );
      questionSaved = true;

      yield { event: 'start', data: { sessionId, ts: Date.now() } };
      yield {
        event: 'session_started',
        data: { conversationId: sessionId, isNew },
      };

      const platform = await this.loadPlatformContextService.execute(
        platformId,
        userId,
      );
      const ctx: ToolContext = {
        platformId,
        subdomain: platform.subdomain,
        userId,
        access,
        confirmed: message.trim().startsWith(CONFIRM_PREFIX),
        currency: platform.currency,
        billing,
        assertLimit: (key) =>
          this.checkEntitlementService.assertLimit(platformId, billing, key),
        services: this.buildToolServicesService.execute(),
      };

      session = await this.sessions.load({
        platformId,
        userId,
        sessionId,
        staticPrompt: ATLAS_STATIC_PROMPT,
        dynamicContext: buildDynamicContext(new Date(), {
          userName: platform.userName,
          platformName: platform.platformName,
          subdomain: platform.subdomain,
          currency: platform.currency,
          access,
          page: args.context,
        }),
      });
      const inScope =
        !scopeCheckEnabled() ||
        (await this.checkScopeService.execute(message, session.messages));
      session.messages.push({ role: 'user', content: message });

      if (!inScope) {
        finalText = outOfScopeReply(message);
        streamed = finalText;
        yield { event: 'token', data: { content: finalText } };
        session.messages.push({ role: 'assistant', content: finalText });
      } else {
        const loop = this.streamLoopService.execute(session, ctx, {
          signal,
          usage,
          toolCalls,
        });
        for (;;) {
          const step = await loop.next();
          if (step.done) {
            finalText = step.value.finalText;
            break;
          }
          if (step.value.event === 'token') streamed += step.value.data.content;
          yield step.value;
        }
      }
    } catch (error) {
      failure = error;
      this.logger.error(
        `assistant run failed: ${(error as Error)?.message}`,
        (error as Error)?.stack,
      );
    }

    const reason = signal.aborted ? (signal.reason as RunAbortReason) : null;
    const status =
      failure || (reason && reason !== 'stop')
        ? AssistantMessageStatus.FAILED
        : reason
          ? AssistantMessageStatus.STOPPED
          : AssistantMessageStatus.COMPLETE;
    const saved =
      status === AssistantMessageStatus.COMPLETE ? finalText : streamed;

    if (session) {
      const last = session.messages[session.messages.length - 1];
      if (
        saved &&
        status !== AssistantMessageStatus.COMPLETE &&
        last?.role !== 'assistant'
      ) {
        session.messages.push({ role: 'assistant', content: saved });
      }
      await this.sessions
        .save(session)
        .catch((error: Error) =>
          this.logger.error(`saving session failed: ${error?.message}`),
        );
    }

    const totals = sum(usage);
    const credits = await this.chargeCredits(
      platformId,
      billing,
      totals.total_tokens,
    );
    if (credits) yield { event: 'credits', data: credits };

    if (questionSaved) {
      try {
        await this.persistence.recordAssistantMessage(
          conversation._id as Types.ObjectId,
          saved,
          status,
          {
            aiModel: chatModel(),
            promptTokens: totals.prompt_tokens,
            completionTokens: totals.completion_tokens,
            totalTokens: totals.total_tokens,
            toolCalls: toolCalls.length ? toolCalls : undefined,
          },
        );
        if (fallbackTitle && saved) {
          this.persistence.generateTitleInBackground(
            conversation._id as Types.ObjectId,
            fallbackTitle,
            message,
            saved,
          );
        }
      } catch (error) {
        this.logger.error(
          `persisting reply failed: ${(error as Error)?.message}`,
          (error as Error)?.stack,
        );
      }
    }

    if (failure) yield { event: 'error', data: describeFailure(failure) };
    else if (reason === 'timeout')
      yield {
        event: 'error',
        data: {
          code: AtlasRunErrorCode.TIMEOUT,
          message: 'استغرق الردّ وقتًا أطول من المسموح، فتم إيقافه.',
        },
      };
    else if (reason === 'shutdown')
      yield {
        event: 'error',
        data: {
          code: AtlasRunErrorCode.SHUTTING_DOWN,
          message: 'انقطع الردّ بسبب تحديث الخادم. يُرجى إعادة السؤال.',
        },
      };
    else
      yield {
        event: 'done',
        data: {
          ts: Date.now(),
          ...(reason === 'stop' ? { stopped: true } : {}),
        },
      };
  }

  private async chargeCredits(
    platformId: string,
    billing: ResolvedBilling,
    totalTokens: number,
  ): Promise<{ charged: number; remaining: number | null } | null> {
    if (totalTokens <= 0) return null;
    const charged = tokensToCredits(totalTokens);
    try {
      await this.meterQuotaService.settle(
        platformId,
        billing,
        'atlas_credits',
        charged,
      );
      const status = await this.meterQuotaService.status(
        platformId,
        billing,
        'atlas_credits',
      );
      return { charged, remaining: status.remaining };
    } catch (error) {
      this.logger.error(
        `charging atlas credits failed · platform=${platformId} · ${(error as Error)?.message}`,
      );
      return null;
    }
  }

  resetSession(
    platformId: string,
    userId: string,
    sessionId: string,
  ): Promise<void> {
    return this.sessions.reset(platformId, userId, sessionId);
  }
}

function describeFailure(error: unknown): {
  code?: string;
  message: string;
  details?: Record<string, unknown>;
} {
  const failure = error as Error & {
    getResponse?: () => unknown;
    getStatus?: () => number;
    status?: unknown;
  };
  const response = failure.getResponse?.() as
    | { code?: string; message?: string; details?: Record<string, unknown> }
    | undefined;

  if (response?.code)
    return {
      code: response.code,
      message: response.message ?? failure.message,
      ...(response.details ? { details: response.details } : {}),
    };

  const httpStatus = failure.getStatus?.();
  if (typeof httpStatus === 'number' && httpStatus < 500)
    return { code: 'REQUEST_REJECTED', message: failure.message };

  if (typeof failure.status === 'number') {
    return {
      code: 'AI_UNAVAILABLE',
      message: 'المساعد غير متاح الآن. يُرجى المحاولة بعد قليل.',
    };
  }
  return { message: 'حدثت مشكلة أثناء إعداد الردّ. يُرجى المحاولة مرة أخرى.' };
}
