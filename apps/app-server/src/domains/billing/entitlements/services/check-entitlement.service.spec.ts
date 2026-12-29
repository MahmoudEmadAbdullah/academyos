import { ForbiddenException, InternalServerErrorException } from '@nestjs/common';
import { ResolvedBilling, valuesOf } from '../utils/resolve-entitlements.util';
import { CheckEntitlementService } from './check-entitlement.service';
import { EntitlementMeters } from './entitlement-meters.service';
import { UNLIMITED } from '@academyos/constants';
import { BillingErrorCode, BillingState } from '@academyos/enums';

const billing = (over: Partial<ResolvedBilling> = {}, values = {}): ResolvedBilling => ({
  state: BillingState.ACTIVE,
  active: true,
  planKey: 'nawa',
  planName: { ar: 'نواة', en: 'Nawa' },
  startsAt: new Date('2026-10-01'),
  endsAt: new Date('2026-11-01'),
  values: valuesOf(values, [], new Date('2026-10-11')),
  ...over,
});

const codeOf = (run: () => unknown): string | undefined => {
  try {
    run();
  } catch (error) {
    return ((error as ForbiddenException).getResponse() as { code?: string }).code;
  }
  return undefined;
};

const rejection = async (run: Promise<unknown>) => {
  const error = await run.then(
    () => null,
    (caught: ForbiddenException) => caught,
  );
  return error ? (error.getResponse() as { code?: string; details?: Record<string, unknown> }) : null;
};

describe('CheckEntitlementService', () => {
  let meters: EntitlementMeters;
  let service: CheckEntitlementService;

  beforeEach(() => {
    meters = new EntitlementMeters();
    service = new CheckEntitlementService(meters);
  });

  describe('assertActive — القفل', () => {
    it('اشتراك شغّال بيعدّي', () => {
      expect(codeOf(() => service.assertActive(billing()))).toBeUndefined();
    });

    it('منتهي ← SUBSCRIPTION_REQUIRED', () => {
      const expired = billing({ active: false, state: BillingState.EXPIRED });
      expect(codeOf(() => service.assertActive(expired))).toBe(BillingErrorCode.SUBSCRIPTION_REQUIRED);
    });

    it('منصّة قديمة والفوترة ماتفعّلتش بتعدّي', () => {
      expect(codeOf(() => service.assertActive(billing({ state: BillingState.LEGACY })))).toBeUndefined();
    });
  });

  describe('assertFeature', () => {
    it('مقفولة ← FEATURE_NOT_AVAILABLE', () => {
      expect(codeOf(() => service.assertFeature(billing({}, { coupons: false }), 'coupons'))).toBe(
        BillingErrorCode.FEATURE_NOT_AVAILABLE,
      );
    });

    it('مفتوحة بتعدّي', () => {
      expect(codeOf(() => service.assertFeature(billing({}, { coupons: true }), 'coupons'))).toBeUndefined();
    });

    it('حدّ قيمته صفر بيتعامل كميزة مقفولة', () => {
      expect(codeOf(() => service.assertFeature(billing({}, { custom_domains: 0 }), 'custom_domains'))).toBe(
        BillingErrorCode.FEATURE_NOT_AVAILABLE,
      );
    });
  });

  describe('assertLimit', () => {
    const used = (count: number) => meters.register('team_members', async () => count);

    it('تحت الحدّ بيعدّي', async () => {
      used(2);
      expect(await rejection(service.assertLimit('p', billing({}, { team_members: 3 }), 'team_members'))).toBeNull();
    });

    it('عند الحدّ ← LIMIT_REACHED بالحدّ والمستعمَل', async () => {
      used(3);
      const result = await rejection(service.assertLimit('p', billing({}, { team_members: 3 }), 'team_members'));
      expect(result?.code).toBe(BillingErrorCode.LIMIT_REACHED);
      expect(result?.details).toMatchObject({ entitlement: 'team_members', limit: 3, used: 3 });
    });

    it('حدّ صفر ← «غير متاحة» مش «٠ من ٠»، ومن غير ما يعدّ', async () => {
      const meter = jest.fn(async () => 0);
      meters.register('team_members', meter);
      const result = await rejection(service.assertLimit('p', billing({}, { team_members: 0 }), 'team_members'));
      expect(result?.code).toBe(BillingErrorCode.FEATURE_NOT_AVAILABLE);
      expect(meter).not.toHaveBeenCalled();
    });

    it('من غير حدّ بيعدّي من غير ما يعدّ', async () => {
      const meter = jest.fn(async () => 9999);
      meters.register('team_members', meter);
      const unlimited = billing({}, { team_members: UNLIMITED });
      expect(await rejection(service.assertLimit('p', unlimited, 'team_members'))).toBeNull();
      expect(meter).not.toHaveBeenCalled();
    });

    it('حدّ من غير عدّاد متسجّل مقفول، مش مفتوح', async () => {
      await expect(service.assertLimit('p', billing({}, { courses: 5 }), 'courses')).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });

    it('مفتاح مش حدّ بيترفض — غلطة مبرمج', async () => {
      await expect(service.assertLimit('p', billing({}, { coupons: true }), 'coupons')).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  it('العدّاد بيتسجّل للحدود بس', () => {
    expect(() => meters.register('coupons', async () => 0)).toThrow();
  });
});
