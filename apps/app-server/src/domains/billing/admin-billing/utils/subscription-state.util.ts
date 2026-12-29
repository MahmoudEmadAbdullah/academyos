import { SubscriptionStatus } from '@academyos/enums';

export const ADMIN_SUBSCRIPTION_STATES = ['paid', 'trial', 'expired'] as const;
export type AdminSubscriptionState = (typeof ADMIN_SUBSCRIPTION_STATES)[number];

export const ADMIN_SUBSCRIPTION_FILTERS = [...ADMIN_SUBSCRIPTION_STATES, 'expiring'] as const;
export type AdminSubscriptionFilter = (typeof ADMIN_SUBSCRIPTION_FILTERS)[number];

export const EXPIRING_SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const CURRENT = { status: { $in: [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE] } };

export function adminSubscriptionState(row: { period: string | null; endsAt: Date }, now: Date): AdminSubscriptionState {
  if (row.endsAt <= now) return 'expired';
  return row.period ? 'paid' : 'trial';
}

export function daysLeft(endsAt: Date, now: Date): number {
  return Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / DAY_MS));
}

export function subscriptionFilterQuery(filter: AdminSubscriptionFilter | null | undefined, now: Date): Record<string, unknown> {
  const soon = new Date(now.getTime() + EXPIRING_SOON_DAYS * DAY_MS);
  switch (filter) {
    case 'paid':
      return { ...CURRENT, period: { $ne: null }, endsAt: { $gt: now } };
    case 'trial':
      return { ...CURRENT, period: null, endsAt: { $gt: now } };
    case 'expired':
      return { ...CURRENT, endsAt: { $lte: now } };
    case 'expiring':
      return { ...CURRENT, period: { $ne: null }, endsAt: { $gt: now, $lte: soon } };
    default:
      return { ...CURRENT };
  }
}
