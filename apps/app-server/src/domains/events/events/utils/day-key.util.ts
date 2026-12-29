import { EVENTS_TIMEZONE } from 'src/shared/constants';

const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: EVENTS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const dayKey = (date: Date): string => formatter.format(date);

export const pastDayKeys = (days: number, from: Date = new Date()): string[] => {
  const keys: string[] = [];
  const noon = new Date(`${dayKey(from)}T12:00:00Z`);
  for (let i = 0; i < days; i++) {
    keys.push(new Date(noon.getTime() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  }
  return keys;
};
