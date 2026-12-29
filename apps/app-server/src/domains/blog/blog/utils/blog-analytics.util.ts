import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { AnalyticsPeriod } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;
const FIXED: Partial<Record<AnalyticsPeriod, number>> = {
  [AnalyticsPeriod.LAST_7_DAYS]: 7,
  [AnalyticsPeriod.LAST_30_DAYS]: 30,
  [AnalyticsPeriod.LAST_90_DAYS]: 90,
};

const ordinal = (day: string): number => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
const fromOrdinal = (value: number): string => new Date(value * DAY_MS).toISOString().slice(0, 10);

export function blogPeriodDays(period: AnalyticsPeriod, now: Date = new Date()): { days: string[]; previousDays: string[] } {
  const today = cairoDay(now);
  const end = ordinal(today);
  const [year, month, day] = today.split('-').map(Number);
  const length =
    FIXED[period] ??
    (period === AnalyticsPeriod.MONTH_TO_DATE ? day : Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / DAY_MS) + 1);
  const start = end - length + 1;
  return {
    days: Array.from({ length }, (_, index) => fromOrdinal(start + index)),
    previousDays: Array.from({ length }, (_, index) => fromOrdinal(start - length + index)),
  };
}

export interface PostViews {
  post: string;
  views: number;
}

export interface PostOrders {
  post: string;
  orders: number;
  revenueMinor: number;
}

export interface PostMeta {
  id: string;
  title: string;
  slug: string;
  publishedAt: Date | null;
  deleted: boolean;
}

export interface BlogPostPerformance {
  id: string;
  title: string;
  slug: string;
  publishedAt: Date | null;
  deleted: boolean;
  views: number;
  orders: number;
  revenueMinor: number;
  conversion: number | null;
}

export function blogPerformance(views: PostViews[], orders: PostOrders[], meta: PostMeta[], limit: number): BlogPostPerformance[] {
  const byId = new Map(meta.map((row) => [row.id, row]));
  const viewMap = new Map(views.map((row) => [row.post, row.views]));
  const orderMap = new Map(orders.map((row) => [row.post, row]));
  const ids = new Set([...viewMap.keys(), ...orderMap.keys()]);

  return [...ids]
    .map((id) => {
      const post = byId.get(id);
      if (!post) return null;
      const viewCount = viewMap.get(id) ?? 0;
      const order = orderMap.get(id);
      return {
        ...post,
        views: viewCount,
        orders: order?.orders ?? 0,
        revenueMinor: order?.revenueMinor ?? 0,
        conversion: viewCount ? Math.round(((order?.orders ?? 0) / viewCount) * 1000) / 10 : null,
      };
    })
    .filter((row): row is BlogPostPerformance => Boolean(row))
    .sort((a, b) => b.orders - a.orders || b.views - a.views || (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0))
    .slice(0, limit);
}
