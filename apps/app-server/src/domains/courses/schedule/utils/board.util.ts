import { SCHEDULE_BOARD_LIMITS } from 'src/shared/constants';

export interface BoardBreak {
  start: string;
  end: string;
}

export interface BoardSettings {
  workDays: number[];
  dayStart: string;
  dayEnd: string;
  step: number;
  defaultDurationMin: number;
  gapMin: number;
  breaks: BoardBreak[];
}

export interface BoardEntryLike {
  id: string | null;
  weekday: number;
  start: string;
  durationMin: number;
  room: string | null;
  instructor: string | null;
  group: string | null;
  title: string;
  once?: string | null;
}

const meet = (a: BoardEntryLike, b: BoardEntryLike) => !(a.once && b.once && a.once !== b.once);

export type BoardIssueKind = 'day' | 'hours' | 'break' | 'step' | 'room' | 'instructor' | 'group' | 'capacity';

export interface BoardIssue {
  kind: BoardIssueKind;
  severity: 'block' | 'warn';
  other: { id: string | null; title: string; weekday: number; start: string; durationMin: number } | null;
}

export const minutesOf = (time: string): number => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const timeOf = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

const overlap = (a: [number, number], b: [number, number]) => a[0] < b[1] && b[0] < a[1];

export const DEFAULT_BOARD_SETTINGS: BoardSettings = {
  workDays: [6, 0, 1, 2, 3, 4],
  dayStart: '09:00',
  dayEnd: '21:00',
  step: 30,
  defaultDurationMin: 90,
  gapMin: 0,
  breaks: [],
};

export function entryIssues(
  entry: BoardEntryLike,
  others: BoardEntryLike[],
  settings: BoardSettings,
  context: { roomCapacity?: number | null; groupSize?: number | null } = {},
): BoardIssue[] {
  const issues: BoardIssue[] = [];
  const start = minutesOf(entry.start);
  const end = start + entry.durationMin;
  const dayStart = minutesOf(settings.dayStart);
  const dayEnd = minutesOf(settings.dayEnd);

  if (!settings.workDays.includes(entry.weekday)) issues.push({ kind: 'day', severity: 'block', other: null });
  if (start < dayStart || end > dayEnd) issues.push({ kind: 'hours', severity: 'block', other: null });
  if ((start - dayStart) % settings.step !== 0 || entry.durationMin % settings.step !== 0) {
    issues.push({ kind: 'step', severity: 'block', other: null });
  }
  if (settings.breaks.some((row) => overlap([start, end], [minutesOf(row.start), minutesOf(row.end)]))) {
    issues.push({ kind: 'break', severity: 'block', other: null });
  }

  for (const other of others) {
    if (entry.id && other.id === entry.id) continue;
    if (other.weekday !== entry.weekday || !meet(entry, other)) continue;
    const oStart = minutesOf(other.start);
    const oEnd = oStart + other.durationMin;
    const ref = { id: other.id, title: other.title, weekday: other.weekday, start: other.start, durationMin: other.durationMin };

    if (entry.room && other.room === entry.room && overlap([start, end + settings.gapMin], [oStart, oEnd + settings.gapMin])) {
      issues.push({ kind: 'room', severity: 'block', other: ref });
    }
    if (entry.instructor && other.instructor === entry.instructor && overlap([start, end], [oStart, oEnd])) {
      issues.push({ kind: 'instructor', severity: 'block', other: ref });
    }
    if (entry.group && other.group === entry.group && overlap([start, end], [oStart, oEnd])) {
      issues.push({ kind: 'group', severity: 'block', other: ref });
    }
  }

  if (context.roomCapacity && context.groupSize && context.groupSize > context.roomCapacity) {
    issues.push({ kind: 'capacity', severity: 'warn', other: null });
  }
  return issues;
}

export const blocking = (issues: BoardIssue[]) => issues.filter((row) => row.severity === 'block');

export function suggestSlots(
  entry: BoardEntryLike,
  others: BoardEntryLike[],
  settings: BoardSettings,
  rooms: (string | null)[],
  limit: number = SCHEDULE_BOARD_LIMITS.suggestions,
): { weekday: number; start: string; room: string | null }[] {
  const order = entry.once ? [entry.weekday] : [...settings.workDays].sort((a, b) => ((a - entry.weekday + 7) % 7) - ((b - entry.weekday + 7) % 7));
  const wanted = minutesOf(entry.start);
  const found: { weekday: number; start: string; room: string | null; score: number }[] = [];
  for (const [rank, weekday] of order.entries()) {
    for (let t = minutesOf(settings.dayStart); t + entry.durationMin <= minutesOf(settings.dayEnd); t += settings.step) {
      for (const room of rooms) {
        const candidate = { ...entry, weekday, start: timeOf(t), room };
        if (weekday === entry.weekday && candidate.start === entry.start && room === entry.room) continue;
        if (blocking(entryIssues(candidate, others, settings)).length) continue;
        found.push({ weekday, start: candidate.start, room, score: rank * 10_000 + Math.abs(t - wanted) + (room === entry.room ? 0 : 1) });
      }
    }
    if (found.length >= limit * 3) break;
  }
  return found
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map(({ weekday, start, room }) => ({ weekday, start, room }));
}

export function settingsError(settings: BoardSettings): string | null {
  const isTime = (value: string) => /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) || value === '24:00';
  if (!settings.workDays.length || settings.workDays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)) return 'days';
  if (!isTime(settings.dayStart) || !isTime(settings.dayEnd) || minutesOf(settings.dayEnd) - minutesOf(settings.dayStart) < 60) return 'hours';
  if (!SCHEDULE_BOARD_LIMITS.steps.includes(settings.step)) return 'step';
  if (!SCHEDULE_BOARD_LIMITS.gaps.includes(settings.gapMin)) return 'gap';
  if (settings.defaultDurationMin % settings.step !== 0 || settings.defaultDurationMin < settings.step) return 'duration';
  if (settings.breaks.length > SCHEDULE_BOARD_LIMITS.breaks) return 'breaks';
  for (const row of settings.breaks) {
    if (!isTime(row.start) || !isTime(row.end) || minutesOf(row.end) <= minutesOf(row.start)) return 'breaks';
    if (minutesOf(row.start) < minutesOf(settings.dayStart) || minutesOf(row.end) > minutesOf(settings.dayEnd)) return 'breaks';
  }
  return null;
}
