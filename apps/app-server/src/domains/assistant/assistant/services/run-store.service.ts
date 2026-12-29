import { Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { RedisService } from 'src/infra/redis/redis.service';
import {
  ATLAS_RUN_IDEMPOTENCY_SEC,
  ATLAS_RUN_LEASE_SEC,
  ATLAS_RUN_RETENTION_SEC,
} from 'src/shared/constants';
import { runMaxMs } from '../runtime.config';
import type { RunMeta, RunStatus } from '../utils/run-events.util';

export interface RunEntry {
  seq: number;
  line: string;
}

export interface RunStore {
  readonly kind: 'redis' | 'memory';
  claim(conversation: string, runId: string): Promise<string | null>;
  renew(conversation: string, runId: string): Promise<void>;
  release(conversation: string, runId: string): Promise<void>;
  active(conversation: string): Promise<string | null>;
  create(meta: RunMeta, first: RunEntry): Promise<void>;
  meta(runId: string): Promise<RunMeta | null>;
  patch(
    runId: string,
    fields: Partial<Pick<RunMeta, 'heartbeatAt' | 'lastSeq'>>,
  ): Promise<void>;
  append(runId: string, entries: RunEntry[]): Promise<void>;
  read(runId: string, after: number): Promise<RunEntry[]>;
  finish(runId: string, state: RunStatus, finishedAt: number): Promise<void>;
  markLost(runId: string, finishedAt: number): Promise<boolean>;
  requestStop(runId: string): Promise<boolean>;
  countFollower(runId: string, delta: 1 | -1): Promise<void>;
  stopRequested(runId: string): Promise<boolean>;
  idempotent(user: string, key: string): Promise<string | null>;
  remember(user: string, key: string, runId: string): Promise<void>;
}

const metaKey = (runId: string) => `atlas:run:${runId}`;
const eventsKey = (runId: string) => `atlas:run:${runId}:ev`;
const activeKey = (conversation: string) => `atlas:active:${conversation}`;
const idemKey = (user: string, key: string) => `atlas:idem:${user}:${key}`;

const initialTtlSec = () =>
  Math.ceil(runMaxMs() / 1000) + ATLAS_RUN_RETENTION_SEC + 60;

const RENEW_IF_OWNER = `if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('EXPIRE', KEYS[1], ARGV[2]) end return 0`;
const RELEASE_IF_OWNER = `if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end return 0`;
const LOSE_IF_RUNNING = `if redis.call('HGET', KEYS[1], 'state') == 'running' then redis.call('HSET', KEYS[1], 'state', 'lost', 'finishedAt', ARGV[1]) return 1 end return 0`;
const COUNT_IF_EXISTS = `if redis.call('EXISTS', KEYS[1]) == 1 then return redis.call('HINCRBY', KEYS[1], 'followers', ARGV[1]) end return 0`;
const STOP_IF_RUNNING = `if redis.call('HGET', KEYS[1], 'state') == 'running' then redis.call('HSET', KEYS[1], 'stopRequested', '1') return 1 end return 0`;

const toMeta = (raw: Record<string, string>): RunMeta | null => {
  if (!raw?.runId) return null;
  return {
    runId: raw.runId,
    platform: raw.platform,
    user: raw.user,
    conversation: raw.conversation,
    state: raw.state as RunStatus,
    startedAt: Number(raw.startedAt) || 0,
    heartbeatAt: Number(raw.heartbeatAt) || 0,
    lastSeq: Number(raw.lastSeq) || 0,
    followers: Number(raw.followers) || 0,
    ...(raw.finishedAt ? { finishedAt: Number(raw.finishedAt) } : {}),
  };
};

const flat = (fields: Record<string, unknown>) =>
  Object.entries(fields).flatMap(([key, value]) =>
    value === undefined ? [] : [key, String(value)],
  );

class RedisRunStore implements RunStore {
  readonly kind = 'redis' as const;

  constructor(private readonly client: () => Redis) {}

  async claim(conversation: string, runId: string) {
    const ok = await this.client().set(
      activeKey(conversation),
      runId,
      'EX',
      ATLAS_RUN_LEASE_SEC,
      'NX',
    );
    return ok
      ? null
      : ((await this.client().get(activeKey(conversation))) ?? null);
  }

  async renew(conversation: string, runId: string) {
    await this.client().eval(
      RENEW_IF_OWNER,
      1,
      activeKey(conversation),
      runId,
      ATLAS_RUN_LEASE_SEC,
    );
  }

  async release(conversation: string, runId: string) {
    await this.client().eval(
      RELEASE_IF_OWNER,
      1,
      activeKey(conversation),
      runId,
    );
  }

  active(conversation: string) {
    return this.client().get(activeKey(conversation));
  }

  async create(meta: RunMeta, first: RunEntry) {
    const ttl = initialTtlSec();
    await this.client()
      .multi()
      .hset(metaKey(meta.runId), ...flat({ ...meta }))
      .xadd(eventsKey(meta.runId), `0-${first.seq}`, 'l', first.line)
      .expire(metaKey(meta.runId), ttl)
      .expire(eventsKey(meta.runId), ttl)
      .exec();
  }

  async meta(runId: string) {
    return toMeta(await this.client().hgetall(metaKey(runId)));
  }

  async patch(runId: string, fields: Partial<RunMeta>) {
    const pairs = flat(fields);
    if (pairs.length) await this.client().hset(metaKey(runId), ...pairs);
  }

  async append(runId: string, entries: RunEntry[]) {
    if (!entries.length) return;
    const pipeline = this.client().pipeline();
    for (const entry of entries)
      pipeline.xadd(eventsKey(runId), `0-${entry.seq}`, 'l', entry.line);
    pipeline.hset(
      metaKey(runId),
      'lastSeq',
      String(entries[entries.length - 1].seq),
    );
    await pipeline.exec();
  }

  async read(runId: string, after: number) {
    const rows = await this.client().xrange(
      eventsKey(runId),
      `0-${after + 1}`,
      '+',
    );
    return rows.map(([id, fields]) => ({
      seq: Number(id.split('-')[1]),
      line: fields[1],
    }));
  }

  async finish(runId: string, state: RunStatus, finishedAt: number) {
    await this.client()
      .multi()
      .hset(metaKey(runId), 'state', state, 'finishedAt', String(finishedAt))
      .expire(metaKey(runId), ATLAS_RUN_RETENTION_SEC)
      .expire(eventsKey(runId), ATLAS_RUN_RETENTION_SEC)
      .exec();
  }

  async markLost(runId: string, finishedAt: number) {
    const won =
      (await this.client().eval(
        LOSE_IF_RUNNING,
        1,
        metaKey(runId),
        String(finishedAt),
      )) === 1;
    if (won) {
      await this.client()
        .multi()
        .expire(metaKey(runId), ATLAS_RUN_RETENTION_SEC)
        .expire(eventsKey(runId), ATLAS_RUN_RETENTION_SEC)
        .exec();
    }
    return won;
  }

  async countFollower(runId: string, delta: 1 | -1) {
    await this.client().eval(COUNT_IF_EXISTS, 1, metaKey(runId), delta);
  }

  async requestStop(runId: string) {
    return (await this.client().eval(STOP_IF_RUNNING, 1, metaKey(runId))) === 1;
  }

  async stopRequested(runId: string) {
    return (await this.client().hget(metaKey(runId), 'stopRequested')) === '1';
  }

  idempotent(user: string, key: string) {
    return this.client().get(idemKey(user, key));
  }

  async remember(user: string, key: string, runId: string) {
    await this.client().set(
      idemKey(user, key),
      runId,
      'EX',
      ATLAS_RUN_IDEMPOTENCY_SEC,
    );
  }
}

interface MemoryRun {
  meta: RunMeta & { stopRequested?: boolean };
  entries: RunEntry[];
}

class MemoryRunStore implements RunStore {
  readonly kind = 'memory' as const;
  private readonly runs = new Map<string, MemoryRun>();
  private readonly locks = new Map<string, { runId: string; until: number }>();
  private readonly keys = new Map<string, { runId: string; until: number }>();

  private expireLater(runId: string, sec: number) {
    setTimeout(() => this.runs.delete(runId), sec * 1000).unref();
  }

  async claim(conversation: string, runId: string) {
    const current = this.locks.get(conversation);
    if (current && current.until > Date.now()) return current.runId;
    this.locks.set(conversation, {
      runId,
      until: Date.now() + ATLAS_RUN_LEASE_SEC * 1000,
    });
    return null;
  }

  async renew(conversation: string, runId: string) {
    const current = this.locks.get(conversation);
    if (current?.runId === runId)
      current.until = Date.now() + ATLAS_RUN_LEASE_SEC * 1000;
  }

  async release(conversation: string, runId: string) {
    if (this.locks.get(conversation)?.runId === runId)
      this.locks.delete(conversation);
  }

  async active(conversation: string) {
    const current = this.locks.get(conversation);
    return current && current.until > Date.now() ? current.runId : null;
  }

  async create(meta: RunMeta, first: RunEntry) {
    this.runs.set(meta.runId, { meta: { ...meta }, entries: [first] });
    this.expireLater(meta.runId, initialTtlSec());
  }

  async meta(runId: string) {
    const run = this.runs.get(runId);
    if (!run) return null;
    const { stopRequested: _stop, ...meta } = run.meta;
    return { ...meta };
  }

  async patch(runId: string, fields: Partial<RunMeta>) {
    const run = this.runs.get(runId);
    if (run) Object.assign(run.meta, fields);
  }

  async append(runId: string, entries: RunEntry[]) {
    const run = this.runs.get(runId);
    if (!run || !entries.length) return;
    run.entries.push(...entries);
    run.meta.lastSeq = entries[entries.length - 1].seq;
  }

  async read(runId: string, after: number) {
    return (this.runs.get(runId)?.entries ?? []).filter(
      (entry) => entry.seq > after,
    );
  }

  async finish(runId: string, state: RunStatus, finishedAt: number) {
    const run = this.runs.get(runId);
    if (!run) return;
    Object.assign(run.meta, { state, finishedAt });
    this.expireLater(runId, ATLAS_RUN_RETENTION_SEC);
  }

  async markLost(runId: string, finishedAt: number) {
    const run = this.runs.get(runId);
    if (run?.meta.state !== 'running') return false;
    Object.assign(run.meta, { state: 'lost', finishedAt });
    return true;
  }

  async countFollower(runId: string, delta: 1 | -1) {
    const run = this.runs.get(runId);
    if (run)
      run.meta.followers = Math.max(0, (run.meta.followers ?? 0) + delta);
  }

  async requestStop(runId: string) {
    const run = this.runs.get(runId);
    if (run?.meta.state !== 'running') return false;
    run.meta.stopRequested = true;
    return true;
  }

  async stopRequested(runId: string) {
    return this.runs.get(runId)?.meta.stopRequested === true;
  }

  async idempotent(user: string, key: string) {
    const entry = this.keys.get(`${user}:${key}`);
    return entry && entry.until > Date.now() ? entry.runId : null;
  }

  async remember(user: string, key: string, runId: string) {
    this.keys.set(`${user}:${key}`, {
      runId,
      until: Date.now() + ATLAS_RUN_IDEMPOTENCY_SEC * 1000,
    });
    setTimeout(
      () => this.keys.delete(`${user}:${key}`),
      ATLAS_RUN_IDEMPOTENCY_SEC * 1000,
    ).unref();
  }
}

@Injectable()
export class RunStoreService {
  private readonly logger = new Logger(RunStoreService.name);
  readonly memory = new MemoryRunStore();
  private readonly redisStore: RedisRunStore;

  constructor(private readonly redisService: RedisService) {
    this.redisStore = new RedisRunStore(() => {
      const client = this.redisService.getClient();
      if (!client || !this.redisService.isReady)
        throw new Error('redis not ready');
      return client;
    });
  }

  pick(): RunStore {
    return this.redisService.isReady ? this.redisStore : this.memory;
  }

  async locate(
    runId: string,
  ): Promise<{ store: RunStore; meta: RunMeta } | null> {
    const local = await this.memory.meta(runId);
    if (local) return { store: this.memory, meta: local };
    if (!this.redisService.isReady) return null;
    try {
      const meta = await this.redisStore.meta(runId);
      return meta ? { store: this.redisStore, meta } : null;
    } catch (error) {
      this.logger.warn(
        `run lookup failed · ${runId} · ${(error as Error).message}`,
      );
      return null;
    }
  }

  async activeRun(conversation: string): Promise<string | null> {
    const local = await this.memory.active(conversation);
    if (local) return local;
    if (!this.redisService.isReady) return null;
    return this.redisStore.active(conversation).catch(() => null);
  }

  async idempotent(user: string, key: string): Promise<string | null> {
    const local = await this.memory.idempotent(user, key);
    if (local) return local;
    if (!this.redisService.isReady) return null;
    return this.redisStore.idempotent(user, key).catch(() => null);
  }
}
