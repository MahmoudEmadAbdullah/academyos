import { TuitionKind } from '@academyos/enums';

export const TUITION_PRICE_KINDS = [TuitionKind.MONTHLY, TuitionKind.SESSION] as const;

export const STUDENT_RENEWAL_REMINDER_DAYS = [3, 1] as const;

export const TUITION_LIMITS = {
  maxPriceMinor: 10_000_000,
  maxPaymentMinor: 50_000_000,
  reason: 200,
  allocations: 60,
  lookbackMonths: 3,
};

export const TUITION_CASH = {
  maxCountedMinor: 1_000_000_000,
  denominations: 20,
  maxPieces: 100_000,
  note: 300,
  drawerList: 300,
};

export const TUITION_REMIND = {
  emailGapMs: 3 * 24 * 3_600_000,
  bulkMax: 200,
  ensureThrottleMs: 60_000,
};
