import {
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { RealtimeBusService } from 'src/infra/realtime/realtime-bus.service';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { translateErrorMessage } from 'src/shared/i18n/translate-error';
import { ATLAS_RUN_FOLLOWERS_PER_USER, ATLAS_RUN_HEARTBEAT_MS, ATLAS_RUN_PING_MS, ATLAS_RUN_SHUTDOWN_DRAIN_MS, ATLAS_RUN_TOKEN_FLUSH_MS } from 'src/shared/constants';
import { maxActiveRuns, runMaxMs } from '../runtime.config';
import {
  type AssistantEvent,
  type AssistantRunArgs,
  type RunLine,
  isTerminalEvent,
} from '../stream.types';
import {
  type RunMeta,
  type RunStatus,
  hasConfirmCard,
  runState,
  shouldNotifyReply,
} from '../utils/run-events.util';
import { ConversationPersistenceService } from './conversation-persistence.service';
import {
  type PreparedTurn,
  type RunAbortReason,
  RunAssistantService,
} from './run-assistant.service';
import { type RunStore, RunStoreService } from './run-store.service';
import { AssistantMessageStatus, AtlasRunErrorCode } from '@academyos/enums';

export interface RunOwner {
  platformId: string;
  userId: string;
}

interface Task {
  runId: string;
  conversation: string;
  abort: AbortController;
  done: Promise<void>;
}

interface Follower {
  user: string;
  close: () => void;
}

export type StartedRun = { runId: string } | { rejected: AssistantEvent };

const lineChannel = (runId: string) => `atlas:run:${runId}`;
const stopChannel = (runId: string) => `atlas:run:${runId}:stop`;
const localized = (
  event: AssistantEvent,
  locale: string | null,
): AssistantEvent =>
  event.event === 'error'
    ? {
        ...event,
        data: {
          ...event.data,
          message: translateErrorMessage(event.data.message, locale),
        },
      }
    : event;

const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms).unref());

@Injectable()
export class AtlasRunService {
  private readonly logger = new Logger(AtlasRunService.name);
  private readonly tasks = new Map<string, Task>();
  private readonly followers = new Set<Follower>();
  private shuttingDown = false;

  constructor(
    private readonly runAssistantService: RunAssistantService,
    private readonly runStoreService: RunStoreService,
    private readonly persistence: ConversationPersistenceService,
    private readonly realtimeBusService: RealtimeBusService,
    private readonly notifyService: NotifyService,
  ) {}

  async start(
    args: AssistantRunArgs,
    idempotencyKey: string | null,
  ): Promise<StartedRun> {
    if (this.shuttingDown) {
      throw new ServiceUnavailableException({
        code: AtlasRunErrorCode.SHUTTING_DOWN,
        message: 'يجري تحديث الخادم الآن. يُرجى المحاولة بعد لحظات.',
      });
    }

    if (idempotencyKey) {
      const existing = await this.runStoreService.idempotent(
        args.userId,
        idempotencyKey,
      );
      if (existing && (await this.locateOwned(existing, args)))
        return { runId: existing };
    }

    if (this.tasks.size >= maxActiveRuns()) {
      throw new HttpException(
        {
          code: AtlasRunErrorCode.OVERLOADED,
          message: 'الخادم مشغول الآن. يُرجى المحاولة بعد لحظات.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const locale = requestLocale();
    const prepared = await this.runAssistantService.prepare(args);
    if (!prepared.ok) return { rejected: localized(prepared.event, locale) };
    const { turn } = prepared;

    const store = this.runStoreService.pick();
    const conversation = String(turn.conversation._id);
    const runId = `run_${randomBytes(12).toString('hex')}`;
    await this.claim(store, conversation, runId, args);

    const now = Date.now();
    const meta: RunMeta = {
      runId,
      platform: args.platformId,
      user: args.userId,
      conversation,
      state: 'running',
      startedAt: now,
      heartbeatAt: now,
      lastSeq: 1,
      followers: 0,
    };
    const first: RunLine = {
      event: 'run_started',
      data: { runId, conversationId: conversation },
      seq: 1,
    };
    try {
      await store.create(meta, { seq: 1, line: JSON.stringify(first) });
      if (idempotencyKey)
        await store.remember(args.userId, idempotencyKey, runId);
    } catch (error) {
      await store.release(conversation, runId).catch(() => undefined);
      throw error;
    }

    const abort = new AbortController();
    const task: Task = { runId, conversation, abort, done: Promise.resolve() };
    task.done = this.drive(task, turn, store, locale).catch((error: Error) =>
      this.logger.error(
        `run ${runId} crashed · ${error?.message}`,
        error?.stack,
      ),
    );
    this.tasks.set(runId, task);
    return { runId };
  }

  private async claim(
    store: RunStore,
    conversation: string,
    runId: string,
    owner: RunOwner,
  ) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const holder = await store.claim(conversation, runId);
      if (!holder) return;
      const found = await this.runStoreService.locate(holder);
      if (
        found &&
        runState(found.meta, Date.now()) === 'running' &&
        found.meta.user === owner.userId
      ) {
        throw new ConflictException({
          code: AtlasRunErrorCode.BUSY,
          message: 'يوجد ردّ قيد الكتابة في هذه المحادثة.',
          details: { runId: holder },
        });
      }
      if (found && runState(found.meta, Date.now()) === 'lost')
        await this.recoverLost(found.store, found.meta);
      await found?.store.release(conversation, holder).catch(() => undefined);
      await store.release(conversation, holder).catch(() => undefined);
    }
    throw new ConflictException({
      code: AtlasRunErrorCode.BUSY,
      message: 'يوجد ردّ قيد الكتابة في هذه المحادثة.',
    });
  }

  private async drive(
    task: Task,
    turn: PreparedTurn,
    store: RunStore,
    locale: string | null,
  ): Promise<void> {
    const { runId, conversation, abort } = task;
    let seq = 1;
    let writes = Promise.resolve();
    let warned = false;
    let tokens = '';
    let flushTimer: NodeJS.Timeout | null = null;
    let streamed = '';
    let final: RunStatus = 'failed';

    const emit = (event: AssistantEvent) => {
      const entry = {
        seq: ++seq,
        line: JSON.stringify({ ...event, seq: seq }),
      };
      writes = writes
        .then(() => store.append(runId, [entry]))
        .then(() =>
          this.realtimeBusService.publish(lineChannel(runId), {
            seq: entry.seq,
          }),
        )
        .catch((error: Error) => {
          if (!warned)
            this.logger.warn(
              `run ${runId} · writing to the run log failed · ${error.message}`,
            );
          warned = true;
        });
    };
    const flush = () => {
      if (flushTimer) clearTimeout(flushTimer);
      flushTimer = null;
      if (!tokens) return;
      const content = tokens;
      tokens = '';
      emit({ event: 'token', data: { content } });
    };
    const push = (event: AssistantEvent) => {
      if (event.event === 'token') {
        tokens += event.data.content;
        streamed += event.data.content;
        flushTimer ??= setTimeout(flush, ATLAS_RUN_TOKEN_FLUSH_MS);
        return;
      }
      flush();
      emit(localized(event, locale));
      if (event.event === 'done')
        final = event.data.stopped ? 'stopped' : 'done';
      else if (event.event === 'error') final = 'failed';
    };

    const stopFor = (reason: RunAbortReason) => {
      if (!abort.signal.aborted) abort.abort(reason);
    };
    const unsubscribe = this.realtimeBusService.subscribe(
      stopChannel(runId),
      () => stopFor('stop'),
    );
    const deadline = setTimeout(() => stopFor('timeout'), runMaxMs());
    const heartbeat = setInterval(() => {
      void Promise.all([
        store.renew(conversation, runId),
        store.patch(runId, { heartbeatAt: Date.now() }),
      ]).catch(() => undefined);
      void store.stopRequested(runId).then(
        (stop) => stop && stopFor('stop'),
        () => undefined,
      );
    }, ATLAS_RUN_HEARTBEAT_MS);

    try {
      for await (const event of this.runAssistantService.execute(
        turn,
        abort.signal,
      ))
        push(event);
    } catch (error) {
      this.logger.error(
        `run ${runId} failed outside the loop · ${(error as Error)?.message}`,
        (error as Error)?.stack,
      );
      push({
        event: 'error',
        data: {
          message: 'حدثت مشكلة أثناء إعداد الردّ. يُرجى المحاولة مرة أخرى.',
        },
      });
    } finally {
      flush();
      clearTimeout(deadline);
      clearInterval(heartbeat);
      unsubscribe();
      await writes;
      const finishedAt = Date.now();
      await store
        .finish(runId, final, finishedAt)
        .catch((error: Error) =>
          this.logger.warn(`run ${runId} · finish failed · ${error.message}`),
        );
      await store.release(conversation, runId).catch(() => undefined);
      this.tasks.delete(runId);
      void this.notifyIfAway(store, turn, runId, final, finishedAt, streamed);
    }
  }

  private async notifyIfAway(
    store: RunStore,
    turn: PreparedTurn,
    runId: string,
    state: RunStatus,
    finishedAt: number,
    text: string,
  ) {
    const meta = await store.meta(runId).catch(() => null);
    if (!shouldNotifyReply(state, meta?.followers ?? 0)) return;
    this.notifyService.assistantReplyReady(
      turn.args.platformId,
      turn.args.userId,
      {
        runId,
        conversation: String(turn.conversation._id),
        title: turn.conversation.title ?? '',
        needsConfirm: hasConfirmCard(text),
      },
    );
  }

  async open(
    runId: string,
    owner: RunOwner,
  ): Promise<{ store: RunStore; meta: RunMeta }> {
    const found = await this.locateOwned(runId, owner);
    if (!found)
      throw new NotFoundException({
        code: AtlasRunErrorCode.NOT_FOUND,
        message: 'لم يعد هذا الردّ متاحًا.',
      });
    return found;
  }

  private async locateOwned(runId: string, owner: RunOwner) {
    if (!/^run_[a-f0-9]{24}$/.test(runId)) return null;
    const found = await this.runStoreService.locate(runId);
    if (
      !found ||
      found.meta.platform !== owner.platformId ||
      found.meta.user !== owner.userId
    )
      return null;
    return found;
  }

  async *follow(
    handle: { store: RunStore; meta: RunMeta },
    after: number,
    options: { replay: boolean; signal: AbortSignal },
  ): AsyncGenerator<RunLine, void, void> {
    const { store, meta } = handle;
    const { runId } = meta;
    let wake: (() => void) | null = null;
    let fresh = false;
    const unsubscribe = this.realtimeBusService.subscribe(
      lineChannel(runId),
      () => {
        fresh = true;
        wake?.();
      },
    );
    const onAbort = () => wake?.();
    options.signal.addEventListener('abort', onAbort);
    const follower: Follower = { user: meta.user, close: () => wake?.() };
    let closed = false;
    follower.close = () => {
      closed = true;
      wake?.();
    };
    this.register(follower);

    let last = after;
    let backlog = options.replay;
    await store.countFollower(runId, 1).catch(() => undefined);
    try {
      while (!options.signal.aborted && !closed) {
        fresh = false;
        const rows = await store.read(runId, last);
        for (const row of rows) {
          const line = JSON.parse(row.line) as RunLine;
          last = row.seq;
          yield backlog ? { ...line, replay: true } : line;
          if (isTerminalEvent(line.event)) return;
        }
        backlog = false;
        if (rows.length) continue;

        const current = await store.meta(runId);
        if (!current) return;
        const state = runState(current, Date.now());
        if (state === 'lost') {
          await this.recoverLost(store, current);
          yield localized(
            {
              event: 'error',
              data: {
                code: AtlasRunErrorCode.LOST,
                message: 'انقطع الردّ قبل اكتماله. يُرجى إعادة السؤال.',
              },
            },
            requestLocale(),
          );
          return;
        }
        if (state !== 'running') {
          if ((await store.read(runId, last)).length) continue;
          yield localized(
            {
              event: 'error',
              data: {
                code: AtlasRunErrorCode.LOST,
                message: 'انقطع الردّ قبل اكتماله. يُرجى إعادة السؤال.',
              },
            },
            requestLocale(),
          );
          return;
        }
        if (fresh) continue;

        const woke = await new Promise<boolean>((resolve) => {
          const timer = setTimeout(() => resolve(false), ATLAS_RUN_PING_MS);
          wake = () => {
            clearTimeout(timer);
            resolve(true);
          };
        });
        wake = null;
        if (!woke) {
          yield { event: 'ping', data: {} };
        }
      }
    } finally {
      void store.countFollower(runId, -1).catch(() => undefined);
      unsubscribe();
      options.signal.removeEventListener('abort', onAbort);
      this.followers.delete(follower);
    }
  }

  private register(follower: Follower) {
    this.followers.add(follower);
    const mine = [...this.followers].filter(
      (item) => item.user === follower.user,
    );
    for (const old of mine.slice(
      0,
      Math.max(0, mine.length - ATLAS_RUN_FOLLOWERS_PER_USER),
    )) {
      old.close();
      this.followers.delete(old);
    }
  }

  async stop(runId: string, owner: RunOwner): Promise<boolean | null> {
    const found = await this.locateOwned(runId, owner);
    if (!found) return null;
    if (runState(found.meta, Date.now()) !== 'running') return false;
    const marked = await found.store.requestStop(runId);
    if (!marked) return false;
    this.tasks.get(runId)?.abort.abort('stop' satisfies RunAbortReason);
    void this.realtimeBusService.publish(stopChannel(runId), { stop: true });
    return true;
  }

  async stopActive(conversation: string, owner: RunOwner): Promise<void> {
    const active = await this.activeFor(conversation, owner);
    if (active) await this.stop(active.runId, owner);
  }

  async activeFor(
    conversation: string,
    owner: RunOwner,
  ): Promise<{ runId: string; lastSeq: number } | null> {
    const runId = await this.runStoreService.activeRun(conversation);
    if (!runId) return null;
    const found = await this.locateOwned(runId, owner);
    if (!found) return null;
    const state = runState(found.meta, Date.now());
    if (state === 'lost') {
      await this.recoverLost(found.store, found.meta);
      return null;
    }
    return state === 'running' ? { runId, lastSeq: found.meta.lastSeq } : null;
  }

  private async recoverLost(store: RunStore, meta: RunMeta): Promise<void> {
    try {
      if (!(await store.markLost(meta.runId, Date.now()))) return;
      const text = (await store.read(meta.runId, 0))
        .map((row) => JSON.parse(row.line) as RunLine)
        .map((line) => (line.event === 'token' ? line.data.content : ''))
        .join('');
      await this.persistence.recordAssistantMessage(
        meta.conversation,
        text,
        AssistantMessageStatus.FAILED,
      );
      await store.release(meta.conversation, meta.runId);
      this.logger.warn(
        `run ${meta.runId} lost (instance died) — saved ${text.length} chars`,
      );
    } catch (error) {
      this.logger.error(
        `recovering lost run ${meta.runId} failed · ${(error as Error).message}`,
      );
    }
  }

  async drain(): Promise<void> {
    this.shuttingDown = true;
    const running = [...this.tasks.values()];
    if (running.length) {
      this.logger.log(
        `waiting for ${running.length} atlas run(s) before shutdown`,
      );
      const all = Promise.allSettled(running.map((task) => task.done));
      await Promise.race([all, sleep(ATLAS_RUN_SHUTDOWN_DRAIN_MS)]);
      for (const task of this.tasks.values())
        task.abort.abort('shutdown' satisfies RunAbortReason);
      await Promise.race([
        Promise.allSettled([...this.tasks.values()].map((task) => task.done)),
        sleep(10_000),
      ]);
    }
    for (const follower of [...this.followers]) follower.close();
  }
}
