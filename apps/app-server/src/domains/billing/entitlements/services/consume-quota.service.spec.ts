import { ForbiddenException } from '@nestjs/common';
import { ResolvedBilling, valuesOf } from '../utils/resolve-entitlements.util';
import { ConsumeQuotaService } from './consume-quota.service';
import { UNLIMITED } from '@academyos/constants';
import { BillingErrorCode, BillingState } from '@academyos/enums';

const PLATFORM = '6abd6ae118f86d8e73063096';

const billing = (values = {}): ResolvedBilling => ({
  state: BillingState.ACTIVE,
  active: true,
  planKey: 'nawa',
  planName: { ar: 'نواة', en: 'Nawa' },
  startsAt: new Date('2026-10-01'),
  endsAt: new Date('2026-11-01'),
  values: valuesOf(values, [], new Date('2026-10-11')),
});

const rejection = async (run: Promise<unknown>) => {
  const error = await run.then(
    () => null,
    (caught: ForbiddenException) => caught,
  );
  return error ? (error.getResponse() as { code?: string; details?: Record<string, unknown> }) : null;
};

const build = (state: { monthly: 'room' | 'full'; extra: number }) => {
  const counter = {
    updateOne: jest.fn(() =>
      state.monthly === 'full' ? Promise.reject(Object.assign(new Error('dup'), { code: 11000 })) : Promise.resolve({}),
    ),
  };
  const balance = {
    updateOne: jest.fn((filter: { remaining: { $gte: number } }) => {
      const amount = filter.remaining.$gte;
      if (state.extra < amount) return Promise.resolve({ modifiedCount: 0 });
      state.extra -= amount;
      return Promise.resolve({ modifiedCount: 1 });
    }),
  };
  return { service: new ConsumeQuotaService(counter as never, balance as never), counter, balance, state };
};

describe('ConsumeQuotaService', () => {
  it('حصّة الشهر فيها مكان ← المشترى مابيتلمسش', async () => {
    const { service, balance } = build({ monthly: 'room', extra: 50 });
    await service.execute(PLATFORM, billing({ atlas_credits: 100 }), 'atlas_credits');
    expect(balance.updateOne).not.toHaveBeenCalled();
  });

  it('حصّة الشهر خلصت ← الخصم من المشترى', async () => {
    const { service, state } = build({ monthly: 'full', extra: 3 });
    await service.execute(PLATFORM, billing({ atlas_credits: 100 }), 'atlas_credits');
    expect(state.extra).toBe(2);
  });

  it('الاتنين خلصوا ← QUOTA_EXHAUSTED وقابلة للشراء', async () => {
    const { service } = build({ monthly: 'full', extra: 0 });
    const refused = await rejection(service.execute(PLATFORM, billing({ atlas_credits: 100 }), 'atlas_credits'));
    expect(refused?.code).toBe(BillingErrorCode.QUOTA_EXHAUSTED);
    expect(refused?.details).toMatchObject({ entitlement: 'atlas_credits', limit: 100, purchasable: true });
  });

  it('باقة حصّتها صفر ← الميزة غير متاحة، والمشترى مابيتصرفش', async () => {
    const { service, balance, state } = build({ monthly: 'full', extra: 500 });
    const refused = await rejection(service.execute(PLATFORM, billing({ atlas_credits: 0 }), 'atlas_credits'));
    expect(refused?.code).toBe(BillingErrorCode.FEATURE_NOT_AVAILABLE);
    expect(refused?.details).toMatchObject({ purchasable: false });
    expect(balance.updateOne).not.toHaveBeenCalled();
    expect(state.extra).toBe(500);
  });

  it('طلب أكبر من حصّة الشهر كلها ← من المشترى مباشرةً', async () => {
    const { service, counter, state } = build({ monthly: 'room', extra: 40 });
    await service.execute(PLATFORM, billing({ ai_essay_grading: 5 }), 'ai_essay_grading', 30);
    expect(counter.updateOne).not.toHaveBeenCalled();
    expect(state.extra).toBe(10);
  });

  it('المشترى مايكفّيش الطلب كله ← مرفوض ومابيتخصمش جزء', async () => {
    const { service, state } = build({ monthly: 'full', extra: 2 });
    const refused = await rejection(service.execute(PLATFORM, billing({ ai_essay_grading: 5 }), 'ai_essay_grading', 3));
    expect(refused?.code).toBe(BillingErrorCode.QUOTA_EXHAUSTED);
    expect(state.extra).toBe(2);
  });

  it('من غير حدّ ← مفيش رفض ولا مشترى', async () => {
    const { service, balance } = build({ monthly: 'room', extra: 0 });
    await service.execute(PLATFORM, billing({ atlas_credits: UNLIMITED }), 'atlas_credits');
    expect(balance.updateOne).not.toHaveBeenCalled();
  });

  it('حدّ مش حصّة ← خطأ برمجة مش رفض', async () => {
    const { service } = build({ monthly: 'room', extra: 0 });
    await expect(service.execute(PLATFORM, billing({ courses: 2 }), 'courses')).rejects.toThrow();
  });
});
