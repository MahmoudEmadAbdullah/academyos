import { formatFor, getMessages } from './i18n';
export interface PlanCard {
  id: string;
  title: string;
  scope: 'COURSE' | 'BUNDLE' | 'ALL' | string;
  priceMinor: number;
  listPriceMinor?: number;
  earlyEndsAt?: string | null;
  currency: string | null;
  durationDays: number | null;
  courses: { title: string; slug: string; href: string }[];
  checkoutHref: string | null;
}

export const resolvedPlans = (resolved: Record<string, unknown> | null | undefined): PlanCard[] | null => {
  const plans = resolved?.planIds ?? resolved?.plans;
  return Array.isArray(plans) ? (plans as PlanCard[]).map(livePlan) : null;
};

const livePlan = (plan: PlanCard): PlanCard => {
  if (!plan.earlyEndsAt || typeof plan.listPriceMinor !== 'number') return plan;
  const ends = Date.parse(plan.earlyEndsAt);
  return Number.isFinite(ends) && ends > Date.now() && plan.priceMinor < plan.listPriceMinor
    ? plan
    : { ...plan, priceMinor: plan.listPriceMinor, earlyEndsAt: null };
};

export const planSale = (plan: PlanCard, locale: string): { was: string; save: string; endsAt: string } | null => {
  if (!planOnSale(plan)) return null;
  const m = getMessages(locale);
  const list = plan.listPriceMinor as number;
  return {
    was: formatFor(locale).money(list, plan.currency),
    save: m.sale.save(m.common.percent(Math.round((1 - plan.priceMinor / list) * 100))),
    endsAt: plan.earlyEndsAt as string,
  };
};

export const planOnSale = (plan: PlanCard): boolean =>
  Boolean(plan.earlyEndsAt) && typeof plan.listPriceMinor === 'number' && plan.priceMinor < plan.listPriceMinor;

export const planPrice = (plan: PlanCard, locale: string): string => formatFor(locale).money(plan.priceMinor, plan.currency);

export const planPeriod = (plan: PlanCard, locale: string): string => {
  const m = getMessages(locale);
  return plan.durationDays ? m.common.period(plan.durationDays) : m.common.once;
};

export const planAccess = (plan: PlanCard, locale: string): string => getMessages(locale).common.accessFor(plan.durationDays);

export const featuredPlan = (plans: PlanCard[]): string | null => {
  if (!plans.length) return null;
  const perDay = (plan: PlanCard) => plan.priceMinor / (plan.durationDays ?? 5 * 365);
  return plans.reduce((min, plan) => (perDay(plan) < perDay(min) ? plan : min)).id;
};

export const planGroupStyle = (
  settings: { placement?: string; width?: string },
  count: number,
): {
  maxInlineSize?: string;
  marginInlineStart?: string;
  marginInlineEnd?: string;
} => {
  if (!settings.width && !settings.placement) return {};
  const width =
    settings.width === 'full' ? undefined : settings.width === 'half' ? 'min(100%, max(50%, 380px))' : `min(100%, ${Math.max(count, 1) * 420}px)`;
  const placement = settings.placement ?? 'center';
  return {
    maxInlineSize: width,
    marginInlineStart: placement === 'start' ? '0' : 'auto',
    marginInlineEnd: placement === 'end' ? '0' : 'auto',
  };
};

export const planColumns = (columns: unknown, count: number): number => Math.max(1, Math.min(Number(columns) || 3, count));
