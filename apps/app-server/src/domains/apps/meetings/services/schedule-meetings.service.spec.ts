import { BadRequestException } from '@nestjs/common';
import { MeetingApiError, MeetingFields } from '../providers/meeting-provider.types';
import { ScheduleMeetingsService } from './schedule-meetings.service';
import { MeetingConnectionStatus, MeetingErrorCode, MeetingProvider } from '@academyos/enums';

const fields = (index: number): MeetingFields => ({ title: `حصّة ${index}`, startsAt: new Date(Date.UTC(2026, 10, 5 + index * 7, 16)), durationMin: 90 });

function setup(options: { failAt?: number; failure?: Error; connection?: Partial<{ status: MeetingConnectionStatus }> | null; available?: boolean } = {}) {
  const created: string[] = [];
  const removed: string[] = [];
  const client = {
    create: jest.fn(async () => {
      if (options.failAt !== undefined && created.length === options.failAt) throw options.failure ?? new Error('boom');
      const id = `m${created.length + 1}`;
      created.push(id);
      return { externalId: id, joinUrl: `https://zoom.us/j/${id}` };
    }),
    update: jest.fn(async () => undefined),
    remove: jest.fn(async (_token: string, id: string) => {
      removed.push(id);
    }),
  };
  const connection = options.connection === null ? null : { _id: 'c1', provider: MeetingProvider.ZOOM, platform: 'p1', status: MeetingConnectionStatus.CONNECTED, ...options.connection };
  const providers = { available: () => options.available ?? true, get: () => client };
  const connections = { byProvider: jest.fn(async () => connection) };
  const tokens = { accessToken: jest.fn(async () => 'token'), markBroken: jest.fn(async () => undefined) };
  const service = new ScheduleMeetingsService(providers as never, connections as never, tokens as never);
  return { service, client, created, removed, tokens };
}

describe('ScheduleMeetingsService.create', () => {
  it('اجتماع لكل حصّة بالترتيب', async () => {
    const { service } = setup();
    const result = await service.create('p1', MeetingProvider.ZOOM, [fields(0), fields(1), fields(2)]);
    expect(result.map((row) => row.externalId)).toEqual(['m1', 'm2', 'm3']);
  });

  it('فشل في النص = اللي اتعمل بيتمسح والخطأ بيوصل للمدرّس', async () => {
    const { service, removed } = setup({ failAt: 2 });
    await expect(service.create('p1', MeetingProvider.ZOOM, [fields(0), fields(1), fields(2)])).rejects.toMatchObject({
      response: { code: MeetingErrorCode.CREATE_FAILED },
    });
    expect(removed).toEqual(['m1', 'm2']);
  });

  it('الإذن اترفض = الربط بيتعلّم مقطوع والرسالة «أعد الربط»', async () => {
    const { service, tokens } = setup({ failAt: 0, failure: new MeetingApiError('revoked', true) });
    await expect(service.create('p1', MeetingProvider.ZOOM, [fields(0)])).rejects.toMatchObject({ response: { code: MeetingErrorCode.BROKEN } });
    expect(tokens.markBroken).toHaveBeenCalled();
  });

  it('من غير ربط أو بربط مقطوع أو من غير مفاتيح = رفض قبل أي نداء', async () => {
    for (const [options, code] of [
      [{ connection: null }, MeetingErrorCode.NOT_CONNECTED],
      [{ connection: { status: MeetingConnectionStatus.BROKEN } }, MeetingErrorCode.BROKEN],
      [{ available: false }, MeetingErrorCode.NOT_CONFIGURED],
    ] as const) {
      const { service, client } = setup(options);
      const error = await service.create('p1', MeetingProvider.ZOOM, [fields(0)]).catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({ code });
      expect(client.create).not.toHaveBeenCalled();
    }
  });
});

describe('ScheduleMeetingsService — التعديل والحذف أفضل مجهود', () => {
  it('عطل المزوّد مابيرميش', async () => {
    const { service, client } = setup();
    client.update.mockRejectedValueOnce(new Error('network'));
    client.remove.mockRejectedValueOnce(new Error('network'));
    await expect(service.update('p1', { provider: MeetingProvider.ZOOM, externalId: 'm1' }, fields(0))).resolves.toBeUndefined();
    await expect(service.remove('p1', [{ provider: MeetingProvider.ZOOM, externalId: 'm1' }])).resolves.toBeUndefined();
  });

  it('ربط اتفصل = مفيش نداء أصلًا', async () => {
    const { service, client } = setup({ connection: null });
    await service.remove('p1', [{ provider: MeetingProvider.ZOOM, externalId: 'm1' }]);
    expect(client.remove).not.toHaveBeenCalled();
  });
});
