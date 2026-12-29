import { cairoDay } from 'src/shared/utils/cairo-day.util';

export interface TemplateSlot {
  weekday: number;
  start: string;
  durationMin: number;
}

export interface PlannedSession {
  startsAt: Date;
  durationMin: number;
  day: string;
  slot: number;
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAY_MS = 86_400_000;

export const isTime = (value: unknown): value is string => typeof value === 'string' && TIME.test(value);

const cairoClock = (date: Date): string =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date);

export function cairoDateTime(day: string, time: string): Date {
  const naive = Date.parse(`${day}T${time}:00Z`);
  for (const offset of [2, 3]) {
    const candidate = new Date(naive - offset * 3_600_000);
    if (cairoDay(candidate) === day && cairoClock(candidate) === time) return candidate;
  }
  return new Date(naive - 2 * 3_600_000);
}

export const weekdayOf = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();

const nextDay = (day: string): string => new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);

export function planSessions(input: {
  startsOn: string;
  endsOn: string;
  slots: TemplateSlot[];
  holidays?: string[];
  from?: Date;
  max?: number;
}): PlannedSession[] {
  const holidays = new Set(input.holidays ?? []);
  const max = input.max ?? 500;
  const result: PlannedSession[] = [];
  if (input.endsOn < input.startsOn) return result;

  for (let day = input.startsOn, guard = 0; day <= input.endsOn && guard < 400; day = nextDay(day), guard += 1) {
    if (holidays.has(day)) continue;
    const weekday = weekdayOf(day);
    input.slots.forEach((slot, index) => {
      if (slot.weekday !== weekday) return;
      const startsAt = cairoDateTime(day, slot.start);
      if (input.from && startsAt.getTime() < input.from.getTime()) return;
      result.push({ startsAt, durationMin: slot.durationMin, day, slot: index });
    });
  }
  result.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return result.slice(0, max);
}

export function overlappingSlots(slots: TemplateSlot[]): [number, number] | null {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  for (let a = 0; a < slots.length; a += 1) {
    for (let b = a + 1; b < slots.length; b += 1) {
      if (slots[a].weekday !== slots[b].weekday) continue;
      const startA = minutes(slots[a].start);
      const startB = minutes(slots[b].start);
      if (startA < startB + slots[b].durationMin && startB < startA + slots[a].durationMin) return [a, b];
    }
  }
  return null;
}

export type ConflictKind = 'room' | 'group' | 'course';

export interface ExistingSession {
  _id: string;
  title: string;
  startsAt: Date;
  durationMin: number;
  room: string | null;
  group: string | null;
  course: string | null;
}

export interface ScheduleConflict {
  startsAt: Date;
  kind: ConflictKind;
  session: { _id: string; title: string; startsAt: Date };
}

export function findConflicts(
  planned: PlannedSession[],
  existing: ExistingSession[],
  target: { room: string | null; group: string | null; course: string | null },
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  for (const session of planned) {
    const start = session.startsAt.getTime();
    const end = start + session.durationMin * 60_000;
    for (const other of existing) {
      const otherStart = other.startsAt.getTime();
      const otherEnd = otherStart + other.durationMin * 60_000;
      if (!(start < otherEnd && otherStart < end)) continue;
      const kind: ConflictKind | null =
        target.room && other.room === target.room
          ? 'room'
          : target.group && other.group === target.group
            ? 'group'
            : target.course && other.course === target.course
              ? 'course'
              : null;
      if (kind) conflicts.push({ startsAt: session.startsAt, kind, session: { _id: other._id, title: other.title, startsAt: other.startsAt } });
    }
  }
  return conflicts;
}
