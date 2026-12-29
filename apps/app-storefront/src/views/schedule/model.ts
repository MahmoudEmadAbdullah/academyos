import { redirect } from 'next/navigation';
import { getI18n } from '@/lib/i18n/current';
import { loginHref } from '@/lib/routes';
import { getMySchedule } from '@/lib/schedule';
import { getAttendancePreview } from '@/lib/attendance';
import { ATTEND_PARAM } from '@/lib/attendance-types';
import { SCHEDULE_SLUG, sessionState, type ScheduleItem } from '@/lib/schedule-types';
import type { readStudent } from '@/lib/student-session';

type Student = Awaited<ReturnType<typeof readStudent>>;

const TZ = 'Africa/Cairo';
const dayKey = (date: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

const cairoMidnight = (key: string): Date => {
  const [y, mo, d] = key.split('-').map(Number);
  const guess = new Date(Date.UTC(y, mo - 1, d, 0, 0, 0));
  const offsetH = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(guess));
  return new Date(guess.getTime() - offsetH * 3_600_000);
};

const weekStartKey = (date: Date): string => {
  const key = dayKey(date);
  const [y, mo, d] = key.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const back = (weekday + 1) % 7;
  return dayKey(new Date(Date.UTC(y, mo - 1, d - back, 12)));
};

const shiftKey = (key: string, days: number): string => {
  const [y, mo, d] = key.split('-').map(Number);
  return dayKey(new Date(Date.UTC(y, mo - 1, d + days, 12)));
};

export async function loadScheduleView(pending: Promise<Student>, query: { week?: string; day?: string; attend?: string }) {
  const requested = query.week && /^\d{4}-\d{2}-\d{2}$/.test(query.week) ? new Date(`${query.week}T12:00:00Z`) : new Date();
  const start = weekStartKey(Number.isNaN(requested.getTime()) ? new Date() : requested);
  const from = cairoMidnight(start);
  const to = cairoMidnight(shiftKey(start, 7));

  const code = typeof query.attend === 'string' && query.attend.length <= 80 ? query.attend : null;
  const [student, data, { m, f, locale }, preview] = await Promise.all([
    pending,
    getMySchedule(from, to),
    getI18n(),
    code ? getAttendancePreview(code) : Promise.resolve(null),
  ]);
  if (!student) redirect(loginHref(code ? `${SCHEDULE_SLUG}?${ATTEND_PARAM}=${encodeURIComponent(code)}` : SCHEDULE_SLUG));

  const now = data ? new Date(data.now) : new Date();
  const serverNow = now.toISOString();
  const today = dayKey(now);
  const items = data?.items ?? [];
  const weekday = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { weekday: 'long', timeZone: TZ });
  const dayNum = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short', timeZone: TZ });
  const time = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { hour: 'numeric', minute: '2-digit', timeZone: TZ });

  const short = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { weekday: 'short', timeZone: TZ });
  const dateOnly = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', timeZone: TZ });

  const next = items.find((item) => !item.cancelled && new Date(item.endsAt ?? item.startsAt) > now) ?? null;

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const key = shiftKey(start, index);
    const noon = new Date(`${key}T12:00:00Z`);
    const rows = items
      .filter((item) => dayKey(new Date(item.startsAt)) === key)
      .map((item) => ({ ...decorate(cancelledCopy(item, m), now, time, serverNow), next: next !== null && item.id === next.id && item.kind === next.kind }));
    return {
      key,
      label: weekday.format(noon),
      short: short.format(noon),
      day: dateOnly.format(noon),
      date: dayNum.format(noon),
      today: key === today,
      past: key < today,
      items: rows,
      count: rows.filter((row) => !row.cancelled).length,
      href: `${SCHEDULE_SLUG}?week=${start}&day=${key}`,
    };
  });

  const asked = typeof query.day === 'string' && weekDays.some((day) => day.key === query.day) ? query.day : null;
  const selectedKey =
    asked ??
    (weekDays.some((day) => day.today) ? today : (weekDays.find((day) => day.items.length)?.key ?? weekDays[0].key));
  const days = weekDays.map((day) => ({ ...day, selected: day.key === selectedKey }));
  const selected = days.find((day) => day.selected)!;

  const later = selected.count === 0 ? days.find((day) => day.key > selected.key && day.count > 0) : undefined;
  const laterRow = later?.items.find((row) => !row.cancelled);

  return {
    m,
    f,
    failed: !data,
    days,
    selected,
    upcoming: later && laterRow ? { label: later.label, start: laterRow.start, href: later.href } : null,
    next: next ? decorate(next, now, time, serverNow) : null,
    serverNow,
    nextDay: next ? weekday.format(new Date(next.startsAt)) : null,
    range: `${dayNum.format(new Date(`${start}T12:00:00Z`))} — ${dayNum.format(new Date(`${shiftKey(start, 6)}T12:00:00Z`))}`,
    current: start === weekStartKey(now),
    prevHref: `${SCHEDULE_SLUG}?week=${shiftKey(start, -7)}`,
    nextHref: `${SCHEDULE_SLUG}?week=${shiftKey(start, 7)}`,
    todayHref: SCHEDULE_SLUG,
    onToday: selected.today,
    total: items.length,
    attend: code
      ? {
          code,
          failed: !preview,
          attendance: preview,
          when: preview?.startsAt ? `${weekday.format(new Date(preview.startsAt))}${m.common.sep}${time.format(new Date(preview.startsAt))}` : null,
        }
      : null,
  };
}

function cancelledCopy(item: ScheduleItem, m: Awaited<ReturnType<typeof getI18n>>['m']): ScheduleItem {
  if (!item.cancelled) return item;
  return { ...item, title: m.schedule.cancelledTitle(item.title), notes: m.schedule.cancelledNote(item.cancelReason), url: null };
}

function decorate(item: ScheduleItem, now: Date, time: Intl.DateTimeFormat, serverNow: string) {
  const starts = new Date(item.startsAt);
  const ends = item.endsAt ? new Date(item.endsAt) : null;
  const state = sessionState(item.startsAt, item.endsAt, now.getTime());
  return {
    ...item,
    start: time.format(starts),
    end: ends ? time.format(ends) : null,
    live: !item.cancelled && state.phase === 'live' && ends !== null,
    done: (ends ?? starts) <= now,
    joinable: item.kind === 'SESSION' && !item.cancelled && Boolean(item.url) && (state.phase === 'soon' || state.phase === 'live'),
    examHref: item.kind === 'EXAM' ? `/account/exams/${item.id}` : null,
    serverNow,
  };
}

export type ScheduleViewProps = Awaited<ReturnType<typeof loadScheduleView>>;
export type ScheduleRow = ScheduleViewProps['days'][number]['items'][number];
export type ScheduleDay = ScheduleViewProps['days'][number];
