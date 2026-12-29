import { dayKey, pastDayKeys } from './day-key.util';
import { AnalyticsPeriod } from '@academyos/enums';

const FIXED_DAYS: Partial<Record<AnalyticsPeriod, number>> = {
  [AnalyticsPeriod.LAST_7_DAYS]: 7,
  [AnalyticsPeriod.LAST_30_DAYS]: 30,
  [AnalyticsPeriod.LAST_90_DAYS]: 90,
};

export const periodLength = (period: AnalyticsPeriod, now: Date = new Date()): number => {
  const fixed = FIXED_DAYS[period];
  if (fixed) return fixed;

  const [year, month, day] = dayKey(now).split('-').map(Number);
  if (period === AnalyticsPeriod.MONTH_TO_DATE) return day;
  return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86_400_000) + 1;
};

export const periodStart = (period: AnalyticsPeriod, now: Date = new Date()): Date => {
  const keys = pastDayKeys(periodLength(period, now), now);
  const first = keys[keys.length - 1];

  const start = new Date(new Date(`${first}T00:00:00Z`).getTime() - 3 * 60 * 60 * 1000);
  return dayKey(start) === first ? start : new Date(start.getTime() + 60 * 60 * 1000);
};
