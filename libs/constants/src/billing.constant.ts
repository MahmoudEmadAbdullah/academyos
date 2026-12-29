import { SubscriptionPeriod } from '@academyos/enums';

export const UNLIMITED = -1;

export const PERIOD_MONTHS: Record<SubscriptionPeriod, number> = {
  [SubscriptionPeriod.MONTHLY]: 1,
  [SubscriptionPeriod.QUARTERLY]: 3,
  [SubscriptionPeriod.YEARLY]: 12,
};

export const PROMO_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{2,23}$/;

export const PROMO_MAX_PERCENT = 90;

export const TOPUP_MIN_MINOR = 10 * 100;

export const PLAN_KEY_PATTERN = /^[a-z][a-z0-9-]{1,38}[a-z0-9]$/;
