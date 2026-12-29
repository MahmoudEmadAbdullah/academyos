import { applyPromoCode, isPromoCode, normalizePromoCode, promoCovers, promoState } from './promo-code.util';
import { PromoDiscountKind, PromoState, SubscriptionPeriod } from '@academyos/enums';

const at = (iso: string) => new Date(iso);
const NOW = at('2026-10-12T12:00:00Z');

describe('applyPromoCode', () => {
  it('النسبة بتتقرّب لتحت', () => {
    expect(applyPromoCode(PromoDiscountKind.PERCENT, 15, 9999)).toEqual({ discountMinor: 1499, amountMinor: 8500 });
  });

  it('المبلغ الثابت بيتطرح', () => {
    expect(applyPromoCode(PromoDiscountKind.FIXED, 5000, 20000)).toEqual({ discountMinor: 5000, amountMinor: 15000 });
  });

  it.each([
    ['نسبة فوق السقف', PromoDiscountKind.PERCENT, 91, 10000],
    ['نسبة ١٠٠٪', PromoDiscountKind.PERCENT, 100, 10000],
    ['مبلغ يساوي المطلوب', PromoDiscountKind.FIXED, 10000, 10000],
    ['مبلغ أكبر من المطلوب', PromoDiscountKind.FIXED, 50000, 10000],
    ['قيمة صفر', PromoDiscountKind.PERCENT, 0, 10000],
    ['قيمة سالبة', PromoDiscountKind.FIXED, -500, 10000],
    ['قيمة مش رقم', PromoDiscountKind.PERCENT, Number.NaN, 10000],
    ['مطلوب صفر', PromoDiscountKind.PERCENT, 10, 0],
    ['خصم بيتقرّب لصفر', PromoDiscountKind.PERCENT, 1, 50],
  ])('مرفوض: %s', (_label, kind, value, amount) => {
    expect(applyPromoCode(kind, value, amount)).toBeNull();
  });

  it('سقف النسبة نفسه مقبول', () => {
    expect(applyPromoCode(PromoDiscountKind.PERCENT, 90, 10000)).toEqual({ discountMinor: 9000, amountMinor: 1000 });
  });
});

describe('normalizePromoCode · isPromoCode', () => {
  it('بيطبّع الحالة والمسافات', () => {
    expect(normalizePromoCode('  welcome-10 ')).toBe('WELCOME-10');
    expect(normalizePromoCode(null)).toBe('');
  });

  it.each(['AB', 'A B C', '-ABC', 'كود', 'A'.repeat(25), '{"$ne":1}'])('شكل مرفوض: %s', (code) => {
    expect(isPromoCode(normalizePromoCode(code))).toBe(false);
  });

  it('شكل مقبول', () => {
    expect(isPromoCode('WELCOME_10')).toBe(true);
  });
});

describe('promoState', () => {
  const base = { active: true, startsAt: null, endsAt: null, maxUses: null, usedCount: 0 };

  it.each([
    ['ساري من غير قيود', base, PromoState.ACTIVE],
    ['موقوف', { ...base, active: false }, PromoState.INACTIVE],
    ['موقوف حتى لو منتهي', { ...base, active: false, endsAt: at('2026-01-01T00:00:00Z') }, PromoState.INACTIVE],
    ['منتهي', { ...base, endsAt: at('2026-10-12T11:59:59Z') }, PromoState.EXPIRED],
    ['لحظة الانتهاء نفسها منتهي', { ...base, endsAt: NOW }, PromoState.EXPIRED],
    ['لسه مابدأش', { ...base, startsAt: at('2026-10-13T00:00:00Z') }, PromoState.SCHEDULED],
    ['وصل السقف', { ...base, maxUses: 3, usedCount: 3 }, PromoState.EXHAUSTED],
    ['تحت السقف', { ...base, maxUses: 3, usedCount: 2 }, PromoState.ACTIVE],
  ])('%s', (_label, promo, expected) => {
    expect(promoState(promo, NOW)).toBe(expected);
  });
});

describe('promoCovers', () => {
  it('القايمة الفاضية = الكل', () => {
    expect(promoCovers({ plans: [], periods: [] }, 'nawa', SubscriptionPeriod.MONTHLY)).toBe(true);
  });

  it('باقة برّه القايمة', () => {
    expect(promoCovers({ plans: ['nawa'], periods: [] }, 'pro', SubscriptionPeriod.MONTHLY)).toBe(false);
  });

  it('فترة برّه القايمة', () => {
    expect(promoCovers({ plans: [], periods: [SubscriptionPeriod.YEARLY] }, 'nawa', SubscriptionPeriod.MONTHLY)).toBe(false);
  });

  it('الاتنين مطابقين', () => {
    expect(promoCovers({ plans: ['nawa'], periods: [SubscriptionPeriod.YEARLY] }, 'nawa', SubscriptionPeriod.YEARLY)).toBe(true);
  });
});
