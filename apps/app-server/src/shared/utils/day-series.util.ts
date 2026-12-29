import { CAIRO_TIMEZONE, cairoDay, startOfCairoDay } from './cairo-day.util';

export { cairoDay, startOfCairoDay };
export const OVERVIEW_TIMEZONE = CAIRO_TIMEZONE;
export const OVERVIEW_DEFAULT_DAYS = 14;
export const OVERVIEW_MAX_DAYS = 92;

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const ordinal = (day: string): number => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
const fromOrdinal = (value: number): string => new Date(value * DAY_MS).toISOString().slice(0, 10);

export interface OverviewRange {
  days: string[];
  previousDays: string[];
}

export function resolveOverviewRange(from: string | null | undefined, to: string | null | undefined, now: Date): OverviewRange {
  const today = ordinal(cairoDay(now));
  let end = to && DAY.test(to) && !Number.isNaN(ordinal(to)) ? Math.min(ordinal(to), today) : today;
  let start = from && DAY.test(from) && !Number.isNaN(ordinal(from)) ? ordinal(from) : end - (OVERVIEW_DEFAULT_DAYS - 1);

  if (start > end) {
    end = today;
    start = end - (OVERVIEW_DEFAULT_DAYS - 1);
  }
  if (end - start + 1 > OVERVIEW_MAX_DAYS) start = end - (OVERVIEW_MAX_DAYS - 1);

  const length = end - start + 1;
  return {
    days: Array.from({ length }, (_, index) => fromOrdinal(start + index)),
    previousDays: Array.from({ length }, (_, index) => fromOrdinal(start - length + index)),
  };
}

export function fillSeries(days: string[], rows: { _id: string; value: number }[]): number[] {
  const byDay = new Map(rows.map((row) => [row._id, row.value]));
  return days.map((day) => byDay.get(day) ?? 0);
}

export const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);
