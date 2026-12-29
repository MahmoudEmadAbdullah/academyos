import { MARKETING_MIN_SAMPLE } from 'src/shared/constants';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const dayOrdinal = (day: string): number => (DAY.test(day) ? Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / DAY_MS : NaN);

export interface FunnelCounts {
  clicks: number;
  visitors: number;
  signups: number;
  platforms: number;
  activated: number;
  customers: number;
  firstRevenueMinor: number;
  laterRevenueMinor: number;
  matured: number;
}

export const EMPTY_FUNNEL: FunnelCounts = {
  clicks: 0,
  visitors: 0,
  signups: 0,
  platforms: 0,
  activated: 0,
  customers: 0,
  firstRevenueMinor: 0,
  laterRevenueMinor: 0,
  matured: 0,
};

export interface FunnelMetrics extends FunnelCounts {
  costMinor: number;
  signupRate: number | null;
  platformRate: number | null;
  activationRate: number | null;
  customerRate: number | null;
  cplMinor: number | null;
  cacMinor: number | null;
  roas: number | null;
  roasToDate: number | null;
  lowSample: boolean;
  maturity: number | null;
}

const ratio = (top: number, bottom: number): number | null => (bottom > 0 ? top / bottom : null);
const perUnit = (cost: number, units: number): number | null => (cost > 0 && units > 0 ? Math.round(cost / units) : null);

export function deriveMetrics(counts: FunnelCounts, costMinor: number): FunnelMetrics {
  const cost = Math.max(0, Math.round(costMinor));
  return {
    ...counts,
    costMinor: cost,
    signupRate: ratio(counts.signups, counts.visitors),
    platformRate: ratio(counts.platforms, counts.signups),
    activationRate: ratio(counts.activated, counts.signups),
    customerRate: ratio(counts.customers, counts.signups),
    cplMinor: perUnit(cost, counts.signups),
    cacMinor: perUnit(cost, counts.customers),
    roas: cost > 0 ? counts.firstRevenueMinor / cost : null,
    roasToDate: cost > 0 ? (counts.firstRevenueMinor + counts.laterRevenueMinor) / cost : null,
    lowSample: counts.signups < MARKETING_MIN_SAMPLE,
    maturity: ratio(counts.matured, counts.signups),
  };
}

export const addFunnel = (a: FunnelCounts, b: Partial<FunnelCounts>): FunnelCounts => {
  const out = { ...a };
  for (const key of Object.keys(EMPTY_FUNNEL) as (keyof FunnelCounts)[]) out[key] += b[key] ?? 0;
  return out;
};

export interface CostSpan {
  from: string;
  to: string;
  amountMinor: number;
}

export function allocateCost(costs: CostSpan[], range: { from: string; to: string }): number {
  const start = dayOrdinal(range.from);
  const end = dayOrdinal(range.to);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 0;
  let total = 0;
  for (const cost of costs) {
    const from = dayOrdinal(cost.from);
    const to = dayOrdinal(cost.to);
    if (Number.isNaN(from) || Number.isNaN(to) || to < from || cost.amountMinor <= 0) continue;
    const inside = Math.min(to, end) - Math.max(from, start) + 1;
    if (inside <= 0) continue;
    total += (cost.amountMinor * inside) / (to - from + 1);
  }
  return Math.round(total);
}

export const windowEnd = (registeredAt: Date, windowDays: number): Date => new Date(registeredAt.getTime() + windowDays * DAY_MS);

export const windowMs = (windowDays: number): number => windowDays * DAY_MS;
