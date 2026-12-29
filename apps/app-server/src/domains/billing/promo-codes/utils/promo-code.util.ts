import { PROMO_CODE_PATTERN, PROMO_MAX_PERCENT } from '@academyos/constants';
import { PromoDiscountKind, PromoState, SubscriptionPeriod } from '@academyos/enums';

export interface PromoQuote {
  discountMinor: number;
  amountMinor: number;
}

export function applyPromoCode(kind: PromoDiscountKind, value: number, amountMinor: number): PromoQuote | null {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0) return null;
  if (!Number.isFinite(value) || value <= 0) return null;
  if (kind === PromoDiscountKind.PERCENT && value > PROMO_MAX_PERCENT) return null;

  const discountMinor = kind === PromoDiscountKind.PERCENT ? Math.floor((amountMinor * value) / 100) : Math.floor(value);
  const left = amountMinor - discountMinor;

  if (discountMinor <= 0 || left <= 0) return null;
  return { discountMinor, amountMinor: left };
}

export const normalizePromoCode = (raw: unknown): string =>
  String(raw ?? '')
    .trim()
    .toUpperCase();

export const isPromoCode = (code: string): boolean => PROMO_CODE_PATTERN.test(code);

export interface PromoStateInput {
  active: boolean;
  startsAt?: Date | null;
  endsAt?: Date | null;
  maxUses?: number | null;
  usedCount: number;
}

export function promoState(promo: PromoStateInput, now: Date): PromoState {
  if (!promo.active) return PromoState.INACTIVE;
  if (promo.endsAt && promo.endsAt.getTime() <= now.getTime()) return PromoState.EXPIRED;
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses) return PromoState.EXHAUSTED;
  if (promo.startsAt && promo.startsAt.getTime() > now.getTime()) return PromoState.SCHEDULED;
  return PromoState.ACTIVE;
}

export function promoCovers(
  promo: { plans?: string[] | null; periods?: SubscriptionPeriod[] | null },
  planKey: string,
  period: SubscriptionPeriod,
): boolean {
  const plans = promo.plans ?? [];
  const periods = promo.periods ?? [];
  return (plans.length === 0 || plans.includes(planKey)) && (periods.length === 0 || periods.includes(period));
}

export const PROMO_LOCKED_FIELDS = ['code', 'kind', 'value'] as const;
