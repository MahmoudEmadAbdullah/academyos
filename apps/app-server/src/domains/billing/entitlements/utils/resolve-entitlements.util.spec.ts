import { ENTITLEMENT_KEYS } from 'src/shared/constants';
import {
  hasRoom,
  isOpen,
  quotaCycle,
  resolveBilling,
  valuesOf,
  ResolveBillingInput,
  SubscriptionLike,
} from './resolve-entitlements.util';
import { UNLIMITED } from '@academyos/constants';
import { BillingState, SubscriptionStatus } from '@academyos/enums';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const NOW = day('2026-10-11');

const sub = (over: Partial<SubscriptionLike> = {}): SubscriptionLike => ({
  status: SubscriptionStatus.ACTIVE,
  startsAt: day('2026-10-01'),
  endsAt: day('2026-11-01'),
  entitlements: { team_members: 5, coupons: true, atlas_credits: 1000 },
  planSnapshot: { key: 'kayan', name: { ar: 'كيان', en: 'Kayan' } },
  ...over,
});

const input = (over: Partial<ResolveBillingInput> = {}): ResolveBillingInput => ({
  now: NOW,
  subscription: null,
  overrides: [],
  legacy: { platformCreatedAt: day('2026-01-01'), launchAt: null, trial: null },
  ...over,
});

describe('resolveBilling', () => {
  it('اشتراك جاري ← ACTIVE بقيم نسخته', () => {
    const result = resolveBilling(input({ subscription: sub() }));
    expect(result.state).toBe(BillingState.ACTIVE);
    expect(result.active).toBe(true);
    expect(result.planKey).toBe('kayan');
    expect(result.values.team_members).toBe(5);
    expect(result.values.coupons).toBe(true);
  });

  it('تجربة جارية ← TRIALING', () => {
    const result = resolveBilling(input({ subscription: sub({ status: SubscriptionStatus.TRIALING }) }));
    expect(result.state).toBe(BillingState.TRIALING);
    expect(result.active).toBe(true);
  });

  it('`endsAt` فات ← EXPIRED من التاريخ، والقيم بتفضل للعرض', () => {
    const result = resolveBilling(input({ subscription: sub({ endsAt: day('2026-10-10') }) }));
    expect(result.state).toBe(BillingState.EXPIRED);
    expect(result.active).toBe(false);
    expect(result.values.team_members).toBe(5);
  });

  it('لحظة الانتهاء نفسها منتهية — مفيش ثانية زيادة', () => {
    expect(resolveBilling(input({ subscription: sub({ endsAt: NOW }) })).active).toBe(false);
  });

  it('المفتاح الغايب عن النسخة بياخد أضيق قيمة', () => {
    const { values } = resolveBilling(input({ subscription: sub() }));
    expect(values.custom_domains).toBe(0);
    expect(values.leak_tracer).toBe(false);
    expect(Object.keys(values).sort()).toEqual([...ENTITLEMENT_KEYS].sort());
  });

  describe('منصّة من غير اشتراك (من قبل الفوترة)', () => {
    it('الفوترة لسه ماتفعّلتش ← LEGACY من غير قيود', () => {
      const result = resolveBilling(input());
      expect(result.state).toBe(BillingState.LEGACY);
      expect(result.active).toBe(true);
      expect(result.values.team_members).toBe(UNLIMITED);
      expect(result.values.leak_tracer).toBe(true);
    });

    const trial = { name: { ar: 'التجربة المجانية', en: 'Free trial' }, entitlements: { courses: 2, exams: true } };

    it('جوّه سبع أيام من التشغيل ← تجربة بحدودها', () => {
      const result = resolveBilling(
        input({ legacy: { platformCreatedAt: day('2026-01-01'), launchAt: day('2026-10-08'), trial } }),
      );
      expect(result.state).toBe(BillingState.TRIALING);
      expect(result.endsAt).toEqual(day('2026-10-15'));
      expect(result.values.courses).toBe(2);
      expect(result.values.team_members).toBe(0);
    });

    it('بعد سبع أيام من التشغيل ← منتهية', () => {
      const result = resolveBilling(
        input({ legacy: { platformCreatedAt: day('2026-01-01'), launchAt: day('2026-10-01'), trial } }),
      );
      expect(result.state).toBe(BillingState.EXPIRED);
      expect(result.active).toBe(false);
    });

    it('اتعملت بعد التشغيل ← التجربة من تاريخ إنشائها', () => {
      const result = resolveBilling(
        input({ legacy: { platformCreatedAt: day('2026-10-09'), launchAt: day('2026-10-01'), trial } }),
      );
      expect(result.startsAt).toEqual(day('2026-10-09'));
      expect(result.active).toBe(true);
    });
  });
});

describe('valuesOf — الاستثناءات', () => {
  it('الاستثناء الساري بيغلب الباقة', () => {
    const values = valuesOf({ team_members: 1 }, [{ key: 'team_members', value: 3, expiresAt: null }], NOW);
    expect(values.team_members).toBe(3);
  });

  it('الاستثناء المنتهي مابيتحسبش', () => {
    const values = valuesOf({ team_members: 1 }, [{ key: 'team_members', value: 3, expiresAt: day('2026-10-10') }], NOW);
    expect(values.team_members).toBe(1);
  });

  it('مفتاح مش في السجلّ بيتجاهل', () => {
    const values = valuesOf({}, [{ key: 'made_up', value: true, expiresAt: null }], NOW);
    expect(values).not.toHaveProperty('made_up');
  });

  it.each([
    ['نوع غلط لميزة', { coupons: 1 as unknown as boolean }, 'coupons', false],
    ['نوع غلط لحدّ', { courses: true as unknown as number }, 'courses', 0],
    ['سالب = من غير حدّ', { courses: -5 }, 'courses', UNLIMITED],
    ['كسر بيتقرّب لتحت', { courses: 2.9 }, 'courses', 2],
  ])('%s', (_name, base, key, expected) => {
    expect(valuesOf(base, [], NOW)[key as 'courses']).toBe(expected);
  });
});

describe('hasRoom / isOpen', () => {
  it.each([
    [3, 2, 1, true],
    [3, 3, 1, false],
    [0, 0, 1, false],
    [UNLIMITED, 9999, 1, true],
    [10, 8, 3, false],
  ])('limit %i · used %i · delta %i ← %s', (limit, used, delta, expected) => {
    expect(hasRoom(limit, used, delta)).toBe(expected);
  });

  it('حدّ صفر مقفول، وأي رقم تاني أو «من غير حدّ» مفتوح', () => {
    expect(isOpen(0)).toBe(false);
    expect(isOpen(1)).toBe(true);
    expect(isOpen(UNLIMITED)).toBe(true);
    expect(isOpen(false)).toBe(false);
    expect(isOpen(true)).toBe(true);
  });
});

describe('فترة الحصّة (quotaCycle)', () => {
  const at = (iso: string) => new Date(iso);
  const sub = (startsAt: string, endsAt: string) => ({ startsAt: at(startsAt), endsAt: at(endsAt) });

  it('من غير اشتراك: الشهر الميلادي بالـUTC زي الأول', () => {
    const cycle = quotaCycle(at('2026-12-31T23:30:00Z'), { startsAt: null, endsAt: null });
    expect(cycle.start).toEqual(day('2026-12-01'));
    expect(cycle.resetsAt).toEqual(day('2027-01-01'));
  });

  it('بتبدأ من يوم الاشتراك وبتتجدّد كل شهر منه', () => {
    const yearly = sub('2026-10-20T10:00:00Z', '2027-10-20T10:00:00Z');
    expect(quotaCycle(at('2026-10-25T00:00:00Z'), yearly)).toEqual({ start: at('2026-10-20T10:00:00Z'), resetsAt: at('2026-11-20T10:00:00Z') });
    expect(quotaCycle(at('2026-11-20T09:59:59Z'), yearly).start).toEqual(at('2026-10-20T10:00:00Z'));
    expect(quotaCycle(at('2026-11-20T10:00:00Z'), yearly).start).toEqual(at('2026-11-20T10:00:00Z'));
    expect(quotaCycle(at('2027-03-01T00:00:00Z'), yearly).start).toEqual(at('2027-02-20T10:00:00Z'));
  });

  it('اشتراك جديد في نصّ الشهر = فترة جديدة (مش حصّة القديم المستهلكة)', () => {
    const old = sub('2026-09-20T00:00:00Z', '2026-10-20T00:00:00Z');
    const renewed = sub('2026-10-25T00:00:00Z', '2026-11-25T00:00:00Z');
    const now = at('2026-10-26T00:00:00Z');
    expect(quotaCycle(now, renewed).start).not.toEqual(quotaCycle(at('2026-10-10T00:00:00Z'), old).start);
    expect(quotaCycle(now, renewed).start).toEqual(at('2026-10-25T00:00:00Z'));
  });

  it('اشتراك يوم ٣١ مابياخدش حصّتين في يومين', () => {
    const monthly = sub('2026-10-31T00:00:00Z', '2026-11-30T00:00:00Z');
    expect(quotaCycle(at('2026-11-01T12:00:00Z'), monthly).start).toEqual(at('2026-10-31T00:00:00Z'));
  });

  it('آخر فترة بتقف عند نهاية الاشتراك (التجربة ٧ أيام)', () => {
    const trial = sub('2026-10-01T00:00:00Z', '2026-10-08T00:00:00Z');
    expect(quotaCycle(at('2026-10-03T00:00:00Z'), trial).resetsAt).toEqual(at('2026-10-08T00:00:00Z'));
  });

  it('آخر الشهر بيتقصّ لآخر يوم في الشهر الأقصر', () => {
    const fromJan31 = sub('2027-01-31T00:00:00Z', '2028-01-31T00:00:00Z');
    expect(quotaCycle(at('2027-02-28T12:00:00Z'), fromJan31).start).toEqual(at('2027-02-28T00:00:00Z'));
    expect(quotaCycle(at('2027-03-31T12:00:00Z'), fromJan31).start).toEqual(at('2027-03-31T00:00:00Z'));
  });
});
