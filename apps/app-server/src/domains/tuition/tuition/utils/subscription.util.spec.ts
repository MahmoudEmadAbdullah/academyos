import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import {
  freezeError,
  installmentsError,
  monthsBetween,
  percentOff,
  plannedCharges,
  subscriptionAccess,
  subscriptionState,
  tuitionAccess,
  widerWindow,
  type AccessCharge,
  type SubscriptionLike,
} from './subscription.util';

const NOW = new Date('2027-02-10T10:00:00Z');
const DAY = 86_400_000;
const sub = (over: Partial<SubscriptionLike> = {}): SubscriptionLike & { _id: unknown } => ({
  _id: 'S1',
  billing: 'monthly',
  priceMinor: 30000,
  discountPercent: 0,
  installments: [],
  startsOn: '2027-01-01',
  endsOn: null,
  freezes: [],
  cancelledAt: null,
  ...over,
});
const paid = (month: string, extra: Partial<AccessCharge> = {}): AccessCharge => ({ month, amountMinor: 100, discountMinor: 0, paidMinor: 100, ...extra });
const owed = (month: string, extra: Partial<AccessCharge> = {}): AccessCharge => ({ month, amountMinor: 100, discountMinor: 0, paidMinor: 0, ...extra });

describe('plannedCharges', () => {
  it('شهري: من شهر البداية لحد الشهر الحالي بمفاتيح ثابتة وخصم بالنسبة', () => {
    const rows = plannedCharges(sub({ discountPercent: 20 }), NOW);
    expect(rows.map((row) => row.key)).toEqual(['sub:S1:2027-01', 'sub:S1:2027-02']);
    expect(rows[0].discountMinor).toBe(6000);
  });

  it('المجمّد مالوش مطلوب، والإلغاء بيوقف عند شهره', () => {
    expect(plannedCharges(sub({ freezes: [{ from: '2027-01', until: '2027-01' }] }), NOW).map((row) => row.month)).toEqual(['2027-02']);
    expect(plannedCharges(sub({ startsOn: '2026-11-01', cancelledAt: new Date('2026-12-15T00:00:00Z') }), NOW).map((row) => row.month)).toEqual(['2026-11', '2026-12']);
  });

  it('سقف الشهور القديمة', () => {
    expect(plannedCharges(sub({ startsOn: '2025-01-01' }), NOW, 3).map((row) => row.month)).toEqual(['2026-12', '2027-01', '2027-02']);
  });

  it('مرّة واحدة: المبلغ كله يوم البداية، أو الدفعات بتواريخها', () => {
    expect(plannedCharges(sub({ billing: 'once', priceMinor: 120000 }), NOW)).toEqual([
      { key: 'sub:S1:i1', kind: 'once', month: '2027-01', dueOn: '2027-01-01', amountMinor: 120000, discountMinor: 0 },
    ]);
    const parts = plannedCharges(sub({ billing: 'once', priceMinor: 900, installments: [{ dueOn: '2027-01-01', amountMinor: 300 }, { dueOn: '2027-03-01', amountMinor: 600 }] }), NOW);
    expect(parts.map((row) => [row.key, row.month])).toEqual([['sub:S1:i1', '2027-01'], ['sub:S1:i2', '2027-03']]);
  });

  it('المجاني والمجموعة مالهمش مطلوبات', () => {
    expect(plannedCharges(sub({ billing: 'free' }), NOW)).toEqual([]);
    expect(plannedCharges(sub({ billing: 'group' }), NOW)).toEqual([]);
  });
});

describe('subscriptionAccess', () => {
  it('شهري مدفوع يناير بس: لحد آخر يناير + المهلة، وحالته «متأخّر» بعدها', () => {
    const window = subscriptionAccess(sub(), [paid('2027-01'), owed('2027-02')], 7, NOW);
    expect(window.paidUntil).toEqual(endOfCairoDay('2027-01-31'));
    expect(window.endsAt).toEqual(new Date(endOfCairoDay('2027-01-31').getTime() + 7 * DAY));
    expect(subscriptionState(sub(), window, new Date('2027-02-05T10:00:00Z'))).toBe('grace');
    expect(subscriptionState(sub(), window, new Date('2027-02-20T00:00:00Z'))).toBe('overdue');
  });

  it('مفيش شهر مسدّد = البداية + المهلة', () => {
    const window = subscriptionAccess(sub({ startsOn: '2027-02-05' }), [owed('2027-02')], 7, NOW);
    expect(window.endsAt).toEqual(new Date(startOfCairoDay('2027-02-05').getTime() + 7 * DAY));
  });

  it('الشهر المجمّد مغطّى، والتجميد الشغّال بيأخّر البداية لأول الشهر اللي بعده', () => {
    const freezes = [{ from: '2027-02', until: '2027-02' }];
    const window = subscriptionAccess(sub({ freezes }), [paid('2027-01')], 7, NOW);
    expect(window.paidUntil).toEqual(endOfCairoDay('2027-02-28'));
    expect(window.startsAt).toEqual(startOfCairoDay('2027-03-01'));
    expect(subscriptionState(sub({ freezes }), window, NOW)).toBe('frozen');
  });

  it('شهر في النصّ ماتسدّدش بيقطع السلسلة حتى لو اللي بعده مسدّد', () => {
    const window = subscriptionAccess(sub({ startsOn: '2026-12-01' }), [paid('2026-12'), owed('2027-01'), paid('2027-02')], 0, NOW);
    expect(window.paidUntil).toEqual(endOfCairoDay('2026-12-31'));
  });

  it('مرّة لمدّة: مدفوع = لحد آخر يوم، والدفعة التانية ماتسدّدتش = ميعادها + المهلة', () => {
    const once = sub({ billing: 'once', endsOn: '2027-06-30' });
    expect(subscriptionAccess(once, [paid('2027-01', { dueOn: '2027-01-01' })], 7, NOW).endsAt).toEqual(endOfCairoDay('2027-06-30'));
    const window = subscriptionAccess(once, [paid('2027-01', { dueOn: '2027-01-01' }), owed('2027-03', { dueOn: '2027-03-01' })], 7, NOW);
    expect(window.endsAt).toEqual(new Date(endOfCairoDay('2027-03-01').getTime() + 7 * DAY));
    expect(subscriptionState(once, window, NOW)).toBe('active');
  });

  it('دايم مدفوع = مفتوح للأبد، ومجاني لحد تاريخ', () => {
    expect(subscriptionAccess(sub({ billing: 'forever' }), [paid('2027-01')], 7, NOW).endsAt).toBeNull();
    expect(subscriptionAccess(sub({ billing: 'free', endsOn: '2027-03-31' }), [], 7, NOW).endsAt).toEqual(endOfCairoDay('2027-03-31'));
    expect(subscriptionState(sub({ billing: 'free', endsOn: '2027-01-31' }), { startsAt: NOW, endsAt: NOW, paidUntil: NOW }, NOW)).toBe('ended');
  });

  it('الإلغاء: لحد آخر المدفوع من غير مهلة، ومن غير مدفوع = لحظة الإلغاء', () => {
    const cancelledAt = new Date('2027-01-15T00:00:00Z');
    expect(subscriptionAccess(sub({ cancelledAt }), [paid('2027-01')], 7, NOW).endsAt).toEqual(endOfCairoDay('2027-01-31'));
    const early = new Date('2027-01-12T00:00:00Z');
    expect(subscriptionAccess(sub({ startsOn: '2027-01-10', cancelledAt: early }), [owed('2027-01')], 7, NOW).endsAt).toEqual(early);
  });

  it('الإعفاء (خصم ١٠٠٪) مسدّد', () => {
    expect(subscriptionAccess(sub(), [{ month: '2027-01', amountMinor: 100, discountMinor: 100, paidMinor: 0 }], 0, NOW).paidUntil).toEqual(endOfCairoDay('2027-01-31'));
  });
});

describe('tuitionAccess', () => {
  const input = { graceDays: 7, sessionAccess: 'clear' as const, freezes: [], now: NOW };
  it('شهري: من أقدم مطلوب، ومفيش مطلوبات = مفتوح', () => {
    expect(tuitionAccess('monthly', [paid('2026-12'), paid('2027-01'), owed('2027-02')], input)!.paidUntil).toEqual(endOfCairoDay('2027-01-31'));
    expect(tuitionAccess('monthly', [], input)!.endsAt).toBeNull();
  });

  it('بالحصّة: أقدم حصّة عليه + المهلة، والإعدادين التانيين', () => {
    const at = new Date('2027-02-01T00:00:00Z');
    expect(tuitionAccess('session', [owed('2027-02', { createdAt: at })], input)!.endsAt).toEqual(new Date(at.getTime() + 7 * DAY));
    expect(tuitionAccess('session', [paid('2027-02')], input)!.endsAt).toBeNull();
    expect(tuitionAccess('session', [owed('2027-02')], { ...input, sessionAccess: 'member' })!.endsAt).toBeNull();
    expect(tuitionAccess('session', [], { ...input, sessionAccess: 'none' })).toBeNull();
  });

  it('أوسع نافذة لكورس في مجموعتين', () => {
    const open = { startsAt: new Date(0), endsAt: null, paidUntil: null };
    const close = { startsAt: new Date(0), endsAt: NOW, paidUntil: NOW };
    expect(widerWindow(close, open)!.endsAt).toBeNull();
    expect(widerWindow(null, close)).toBe(close);
  });
});

describe('الفحوص', () => {
  it('الدفعات', () => {
    expect(installmentsError([], 100, '2027-01-01', null)).toBeNull();
    expect(installmentsError([{ dueOn: '2027-01-01', amountMinor: 50 }], 100, '2027-01-01', null)).toBe('sum');
    expect(installmentsError([{ dueOn: '2027-02-01', amountMinor: 50 }, { dueOn: '2027-01-01', amountMinor: 50 }], 100, '2027-01-01', null)).toBe('order');
    expect(installmentsError([{ dueOn: '2026-12-01', amountMinor: 100 }], 100, '2027-01-01', null)).toBe('range');
  });

  it('التجميد', () => {
    expect(freezeError({ from: '2027-02', until: '2027-03' }, [], NOW, 6)).toBeNull();
    expect(freezeError({ from: '2027-01', until: '2027-01' }, [], NOW, 6)).toBe('past');
    expect(freezeError({ from: '2027-02', until: '2027-12' }, [], NOW, 6)).toBe('long');
    expect(freezeError({ from: '2027-03', until: '2027-03' }, [{ from: '2027-02', until: '2027-04' }], NOW, 6)).toBe('overlap');
  });

  it('النسبة والشهور', () => {
    expect(percentOff(30000, 20)).toBe(6000);
    expect(percentOff(100, 150)).toBe(100);
    expect(monthsBetween('2026-11', '2027-02')).toEqual(['2026-11', '2026-12', '2027-01', '2027-02']);
  });
});
