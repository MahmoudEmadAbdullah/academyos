import type {
  BoardEntry,
  BoardIssueKind,
  BoardSettings,
} from "../../../_hooks/use-schedule-board";
import type { EnumKey, ScheduleBoardColorBy } from "@academyos/enums";

export const minutesOf = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export const timeOf = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;
export const orderedDays = (days: number[]): number[] =>
  WEEK_ORDER.filter((day) => days.includes(day));

export function rowsOf(settings: BoardSettings): string[] {
  const rows: string[] = [];
  for (
    let t = minutesOf(settings.dayStart);
    t < minutesOf(settings.dayEnd);
    t += settings.step
  )
    rows.push(timeOf(t));
  return rows;
}

export type EntryShape = Pick<
  BoardEntry,
  "weekday" | "start" | "durationMin" | "room" | "instructor" | "group"
> & { _id: string | null; once?: string | null };

const overlap = (a: [number, number], b: [number, number]) =>
  a[0] < b[1] && b[0] < a[1];

export function blockingKinds(
  entry: EntryShape,
  others: EntryShape[],
  settings: BoardSettings,
): BoardIssueKind[] {
  const kinds = new Set<BoardIssueKind>();
  const start = minutesOf(entry.start);
  const end = start + entry.durationMin;
  if (!settings.workDays.includes(entry.weekday)) kinds.add("day");
  if (start < minutesOf(settings.dayStart) || end > minutesOf(settings.dayEnd))
    kinds.add("hours");
  if (
    (start - minutesOf(settings.dayStart)) % settings.step !== 0 ||
    entry.durationMin % settings.step !== 0
  )
    kinds.add("step");
  if (
    settings.breaks.some((row) =>
      overlap([start, end], [minutesOf(row.start), minutesOf(row.end)]),
    )
  )
    kinds.add("break");
  for (const other of others) {
    if (entry._id && other._id === entry._id) continue;
    if (other.weekday !== entry.weekday) continue;
    if (entry.once && other.once && entry.once !== other.once) continue;
    const o: [number, number] = [
      minutesOf(other.start),
      minutesOf(other.start) + other.durationMin,
    ];
    if (
      entry.room &&
      other.room === entry.room &&
      overlap([start, end + settings.gapMin], [o[0], o[1] + settings.gapMin])
    )
      kinds.add("room");
    if (
      entry.instructor &&
      other.instructor === entry.instructor &&
      overlap([start, end], o)
    )
      kinds.add("instructor");
    if (entry.group && other.group === entry.group && overlap([start, end], o))
      kinds.add("group");
  }
  return [...kinds];
}

const PALETTE = [
  "#2f54eb",
  "#0d9488",
  "#c026d3",
  "#ea580c",
  "#4f46e5",
  "#0891b2",
  "#be123c",
  "#65a30d",
  "#9333ea",
  "#b45309",
];
export function colorOf(key: string | null): string {
  if (!key) return "#64748b";
  let hash = 0;
  for (let index = 0; index < key.length; index += 1)
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  return PALETTE[hash % PALETTE.length];
}

export function clock(time: string, locale: string): string {
  const [h, m] = time.split(":").map(Number);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2000, 0, 1, h, m)));
}

export function dayName(
  weekday: number,
  locale: string,
  style: "long" | "short" = "long",
): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ar-EG", {
    weekday: style,
    timeZone: "UTC",
  }).format(new Date(Date.UTC(2026, 10, 15 + weekday)));
}

export function durationLabel(minutes: number, locale: string): string {
  const n = (value: number) =>
    new Intl.NumberFormat(locale === "en" ? "en-GB" : "ar-EG").format(value);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === "en")
    return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
  const hours =
    h === 1
      ? "ساعة"
      : h === 2
        ? "ساعتان"
        : h >= 3 && h <= 10
          ? `${n(h)} ساعات`
          : h
            ? `${n(h)} ساعة`
            : "";
  if (!m) return hours;
  if (m === 30 && h) return `${hours} ونصف`;
  if (m === 15 && h) return `${hours} وربع`;
  return h ? `${hours} و${n(m)} دقيقة` : `${n(m)} دقيقة`;
}

export function freeSegments(
  entries: EntryShape[],
  settings: BoardSettings,
  weekday: number,
  room: string,
): { start: string; end: string }[] {
  const dayStart = minutesOf(settings.dayStart);
  const dayEnd = minutesOf(settings.dayEnd);
  const blocked = [
    ...entries
      .filter(
        (entry) =>
          entry.weekday === weekday && entry.room === room && !entry.once,
      )
      .map(
        (entry) =>
          [
            minutesOf(entry.start),
            minutesOf(entry.start) + entry.durationMin + settings.gapMin,
          ] as const,
      ),
    ...settings.breaks.map(
      (row) => [minutesOf(row.start), minutesOf(row.end)] as const,
    ),
  ].sort((a, b) => a[0] - b[0]);

  const free: { start: string; end: string }[] = [];
  let cursor = dayStart;
  const push = (from: number, to: number) => {
    const snapped =
      dayStart + Math.ceil((from - dayStart) / settings.step) * settings.step;
    const end = Math.min(to, dayEnd);
    if (end - snapped >= settings.step)
      free.push({ start: timeOf(snapped), end: timeOf(end) });
  };
  for (const [from, to] of blocked) {
    if (from > cursor) push(cursor, from);
    cursor = Math.max(cursor, to);
  }
  if (cursor < dayEnd) push(cursor, dayEnd);
  return free;
}

const DISTINCT = [
  "#2563eb",
  "#0d9488",
  "#9333ea",
  "#ea580c",
  "#db2777",
  "#16a34a",
  "#ca8a04",
  "#0891b2",
  "#4f46e5",
  "#92400e",
  "#65a30d",
  "#c026d3",
  "#be123c",
  "#0369a1",
];
export function distinctColor(
  key: string | null | undefined,
  order: string[],
): string {
  if (!key) return "#64748b";
  const index = order.indexOf(key);
  if (index < 0) return colorOf(key);
  if (index < DISTINCT.length) return DISTINCT[index];
  return `hsl(${Math.round((index * 137.508) % 360)} 62% 44%)`;
}

export function entryColor(
  names: { course: Map<string, string>; instructor: Map<string, string> },
  colorBy: EnumKey<typeof ScheduleBoardColorBy>,
  entry: { course: string | null; instructor: string | null },
): string {
  return colorBy === "COURSE"
    ? distinctColor(entry.course, [...names.course.keys()])
    : distinctColor(entry.instructor, [...names.instructor.keys()]);
}
