export const CAIRO_TIMEZONE = 'Africa/Cairo';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const isDay = (value: unknown): value is string =>
  typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export const cairoDay = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: CAIRO_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

export function startOfCairoDay(day: string): Date {
  for (const offset of [3, 2]) {
    const candidate = new Date(Date.parse(`${day}T00:00:00Z`) - offset * 60 * 60 * 1000);
    if (cairoDay(candidate) === day && cairoDay(new Date(candidate.getTime() - 1)) !== day) return candidate;
  }
  return new Date(Date.parse(`${day}T00:00:00Z`) - 2 * 60 * 60 * 1000);
}

export function endOfCairoDay(day: string): Date {
  const next = new Date(Date.parse(`${day}T00:00:00Z`) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return startOfCairoDay(next);
}

export function cairoRangeFilter(from?: string | null, to?: string | null): { $gte?: Date; $lt?: Date } | null {
  const filter: { $gte?: Date; $lt?: Date } = {};
  if (isDay(from)) filter.$gte = startOfCairoDay(from);
  if (isDay(to)) filter.$lt = endOfCairoDay(to);
  return filter.$gte || filter.$lt ? filter : null;
}
