import { PERIOD_MONTHS } from '@academyos/constants';
import { QuoteKind, SubscriptionPeriod } from '@academyos/enums';

export interface QuotePlan {
  key: string;
  order: number;
  prices: Record<SubscriptionPeriod, number>;
}

export interface QuoteCurrent {
  planKey: string;
  planOrder: number;
  priceMinor: number;
  startsAt: Date;
  endsAt: Date;
}

export interface SubscriptionQuote {
  kind: QuoteKind;
  priceMinor: number;
  creditMinor: number;
  totalMinor: number;
  startsAt: Date;
  endsAt: Date;
}

export function quoteSubscription(input: {
  now: Date;
  plan: QuotePlan;
  period: SubscriptionPeriod;
  current: QuoteCurrent | null;
  creditAt?: Date | null;
}): SubscriptionQuote {
  const { now, plan, period } = input;
  const priceMinor = plan.prices[period];
  const current = input.current && input.current.endsAt.getTime() > now.getTime() ? input.current : null;

  if (!current) {
    return {
      kind: QuoteKind.NEW,
      priceMinor,
      creditMinor: 0,
      totalMinor: priceMinor,
      startsAt: now,
      endsAt: addMonths(now, PERIOD_MONTHS[period]),
    };
  }

  const pricedAt = input.creditAt?.getTime();
  const at = pricedAt !== undefined && pricedAt >= current.startsAt.getTime() && pricedAt < now.getTime() ? new Date(pricedAt) : now;
  const creditMinor = unusedCredit(current, at);
  const isDowngrade = plan.order < current.planOrder;

  if (isDowngrade || creditMinor >= priceMinor) {
    return {
      kind: QuoteKind.SCHEDULED,
      priceMinor,
      creditMinor: 0,
      totalMinor: 0,
      startsAt: current.endsAt,
      endsAt: addMonths(current.endsAt, PERIOD_MONTHS[period]),
    };
  }

  return {
    kind: plan.key === current.planKey ? QuoteKind.RENEW : QuoteKind.UPGRADE,
    priceMinor,
    creditMinor,
    totalMinor: priceMinor - creditMinor,
    startsAt: now,
    endsAt: addMonths(now, PERIOD_MONTHS[period]),
  };
}

function unusedCredit(current: QuoteCurrent, now: Date): number {
  const total = current.endsAt.getTime() - current.startsAt.getTime();
  const left = current.endsAt.getTime() - now.getTime();
  if (total <= 0 || left <= 0) return 0;
  return Math.floor((current.priceMinor * left) / total);
}

export function addMonths(from: Date, months: number): Date {
  const result = new Date(from);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}
