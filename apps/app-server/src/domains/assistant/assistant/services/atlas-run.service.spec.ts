import { ConflictException } from '@nestjs/common';
import { RealtimeBusService } from 'src/infra/realtime/realtime-bus.service';
import type { RedisService } from 'src/infra/redis/redis.service';
import type {
  AssistantEvent,
  AssistantRunArgs,
  RunLine,
} from '../stream.types';
import { AtlasRunService } from './atlas-run.service';
import type { RunAssistantService } from './run-assistant.service';
import { RunStoreService } from './run-store.service';
import { AtlasRunErrorCode } from '@academyos/enums';

const redis = {
  getClient: () => null,
  isReady: false,
} as unknown as RedisService;
const owner = { platformId: 'p1', userId: 'u1' };
const args = (conversationId?: string): AssistantRunArgs => ({
  message: 'كام طلب النهارده؟',
  conversationId,
  ...owner,
  access: { isOwner: true, actions: [] },
});
const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function setup(words = ['عندك ', '١٢ ', 'طلب', '.'], delay = 30) {
  const execute = async function* (
    _turn: unknown,
    signal: AbortSignal,
  ): AsyncGenerator<AssistantEvent> {
    yield { event: 'start', data: { sessionId: 'c1', ts: 1 } };
    for (const word of words) {
      if (signal.aborted) break;
      await tick(delay);
      yield { event: 'token', data: { content: word } };
    }
    yield {
      event: 'done',
      data: { ts: 2, ...(signal.aborted ? { stopped: true } : {}) },
    };
  };
  const runAssistant = {
    prepare: jest.fn(async (input: AssistantRunArgs) => ({
      ok: true,
      turn: {
        args: input,
        billing: {},
        conversation: { _id: input.conversationId ?? 'c1', title: 'سؤال' },
        isNew: false,
      },
    })),
    execute,
  } as unknown as RunAssistantService;
  const notify = { assistantReplyReady: jest.fn() };
  const persistence = { recordAssistantMessage: jest.fn() };
  const service = new AtlasRunService(
    runAssistant,
    new RunStoreService(redis),
    persistence as never,
    new RealtimeBusService(redis),
    notify as never,
  );
  return { service, notify };
}

async function collect(
  service: AtlasRunService,
  runId: string,
  after: number,
  replay = false,
) {
  const lines: RunLine[] = [];
  const handle = await service.open(runId, owner);
  for await (const line of service.follow(handle, after, {
    replay,
    signal: new AbortController().signal,
  }))
    lines.push(line);
  return lines;
}

const text = (lines: RunLine[]) =>
  lines
    .map((line) => (line.event === 'token' ? line.data.content : ''))
    .join('');

describe('AtlasRunService', () => {
  it('الدور بيكمّل من غير متابع، والمتابع اللي جه في النص بياخد اللي فات والجديد بالترتيب', async () => {
    const { service } = setup();
    const started = await service.start(args('c1'), null);
    if (!('runId' in started)) throw new Error('rejected');

    await tick(70);
    const lines = await collect(service, started.runId, 0, true);

    expect(lines[0]).toMatchObject({
      event: 'run_started',
      seq: 1,
      replay: true,
    });
    expect(text(lines)).toBe('عندك ١٢ طلب.');
    expect(lines.at(-1)?.event).toBe('done');
    const seqs = lines.map((line) => line.seq);
    expect(seqs).toEqual([...seqs].sort((a, b) => a! - b!));
    expect(new Set(seqs).size).toBe(seqs.length);
    expect(lines.some((line) => line.replay)).toBe(true);
    expect(lines.at(-1)?.replay).toBeUndefined();
  });

  it('الرجوع بـafter مابيكرّرش اللي اتعرض', async () => {
    const { service } = setup();
    const started = await service.start(args('c2'), null);
    if (!('runId' in started)) throw new Error('rejected');
    const all = await collect(service, started.runId, 0);
    const middle = all[Math.floor(all.length / 2)].seq!;
    const rest = await collect(service, started.runId, middle, true);
    expect(rest.every((line) => line.seq! > middle)).toBe(true);
    expect(rest.at(-1)?.event).toBe('done');
  });

  it('سؤال تاني والأول شغّال = 409 بـrunId الأول', async () => {
    const { service } = setup(['أ', 'ب', 'ج'], 50);
    const first = await service.start(args('c3'), null);
    if (!('runId' in first)) throw new Error('rejected');
    await expect(service.start(args('c3'), null)).rejects.toMatchObject({
      response: {
        code: AtlasRunErrorCode.BUSY,
        details: { runId: first.runId },
      },
    });
    await expect(service.start(args('c3'), null)).rejects.toBeInstanceOf(
      ConflictException,
    );
    await collect(service, first.runId, 0);
  });

  it('نفس Idempotency-Key = نفس الدور', async () => {
    const { service } = setup();
    const key = '3f1c9a2e-1b2c-4d5e-8f90-123456789abc';
    const first = await service.start(args('c4'), key);
    const again = await service.start(args('c4'), key);
    expect(again).toEqual(first);
    if ('runId' in first) await collect(service, first.runId, 0);
  });

  it('الإيقاف بينهي الدور بـdone {stopped} ومابيبعتش إشعار', async () => {
    const { service, notify } = setup(['١', '٢', '٣', '٤', '٥', '٦'], 40);
    const started = await service.start(args('c5'), null);
    if (!('runId' in started)) throw new Error('rejected');
    await tick(60);
    expect(await service.stop(started.runId, owner)).toBe(true);
    const lines = await collect(service, started.runId, 0);
    expect(lines.at(-1)).toMatchObject({
      event: 'done',
      data: { stopped: true },
    });
    expect(text(lines).length).toBeLessThan(6);
    await tick(10);
    expect(notify.assistantReplyReady).not.toHaveBeenCalled();
    expect(await service.stop(started.runId, owner)).toBe(false);
  });

  it('دور حد تاني أو منصّة تانية = مش موجود', async () => {
    const { service } = setup();
    const started = await service.start(args('c6'), null);
    if (!('runId' in started)) throw new Error('rejected');
    await expect(
      service.open(started.runId, { platformId: 'p2', userId: 'u1' }),
    ).rejects.toMatchObject({
      response: { code: AtlasRunErrorCode.NOT_FOUND },
    });
    await expect(
      service.open(started.runId, { platformId: 'p1', userId: 'u2' }),
    ).rejects.toMatchObject({
      response: { code: AtlasRunErrorCode.NOT_FOUND },
    });
    expect(
      await service.stop(started.runId, { platformId: 'p1', userId: 'u2' }),
    ).toBeNull();
    await collect(service, started.runId, 0);
  });

  it('خلص ومحدّش بيقرا = إشعار «أطلس أنهى الردّ»', async () => {
    const { service, notify } = setup(['تمام'], 5);
    await service.start(args('c7'), null);
    await tick(120);
    expect(notify.assistantReplyReady).toHaveBeenCalledWith(
      'p1',
      'u1',
      expect.objectContaining({ conversation: 'c7', needsConfirm: false }),
    );
  });

  it('الإيقاف الهادي بيرفض الجديد ويستنّى الشغّال', async () => {
    const { service } = setup(['أ', 'ب'], 30);
    const started = await service.start(args('c8'), null);
    await service.drain();
    expect(await service.activeFor('c8', owner)).toBeNull();
    await expect(service.start(args('c9'), null)).rejects.toMatchObject({
      response: { code: AtlasRunErrorCode.SHUTTING_DOWN },
    });
    if ('runId' in started)
      expect((await collect(service, started.runId, 0)).at(-1)?.event).toBe(
        'done',
      );
  });
});
