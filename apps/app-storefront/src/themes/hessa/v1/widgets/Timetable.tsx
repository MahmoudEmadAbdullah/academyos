import type { CSSProperties } from 'react';
import type { Block } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Bell, latinDigits, subject } from './_art';
import { Heading, More, Section, cx } from './_shared';

interface TimetableSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  days?: string;
  startHour?: number;
  hours?: number;
  liveLabel?: string;
  background?: string;
}

interface SlotBlock {
  day?: string;
  start?: string;
  end?: string;
  title?: string;
  place?: string;
  live?: boolean;
  tone?: number;
}

const minutesOf = (value?: string): number | null => {
  const latin = latinDigits(value ?? '');
  const match = latin.trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
};

const clean = (value?: string) => (value ?? '').trim().replace(/\s+/g, ' ');

interface LiveSlot {
  weekday: number;
  start: string;
  end: string;
  title: string;
  place: string | null;
}

const WEEK = [6, 0, 1, 2, 3, 4, 5];

interface Period {
  key: string;
  blockId: string | null;
  day: number;
  from: number;
  to: number;
  title: string;
  place: string | null;
  live: boolean;
  tone: number | string;
}

export function Timetable({ settings, blocks, platform, section }: WidgetProps<TimetableSettings & { schedule?: boolean }>) {
  const live = settings.schedule === false ? [] : ((section.resolved?.schedule as LiveSlot[] | undefined) ?? []);
  const weekdayName = new Intl.DateTimeFormat(platform.locale === 'en' ? 'en-GB' : 'ar-EG', { weekday: 'long', timeZone: 'UTC' });

  let days: string[];
  let start: number;
  let span: number;
  let periods: Period[];

  if (live.length) {
    const present = WEEK.filter((day) => live.some((slot) => slot.weekday === day));
    days = present.map((day) => weekdayName.format(new Date(Date.UTC(2026, 10, 15 + day))));
    const minutes = live.flatMap((slot) => [minutesOf(slot.start), minutesOf(slot.end)]).filter((value): value is number => value !== null);
    start = Math.floor(Math.min(...minutes) / 60) * 60;
    span = Math.min(14, Math.max(1, Math.ceil((Math.max(...minutes) - start) / 60)));
    periods = live.flatMap((slot, index): Period[] => {
      const from = minutesOf(slot.start);
      const to = minutesOf(slot.end);
      const day = present.indexOf(slot.weekday);
      if (from === null || to === null || to <= from || day < 0) return [];
      return [{ key: `live-${index}`, blockId: null, day, from, to, title: slot.title, place: slot.place, live: false, tone: slot.title }];
    });
  } else {
    days = (settings.days ?? '').split(/[,\u060C]/).map(clean).filter(Boolean).slice(0, 7);
    start = Math.min(23, Math.max(0, Math.round(settings.startHour ?? 16))) * 60;
    span = Math.min(14, Math.max(1, Math.round(settings.hours ?? 6)));
    periods = (blocks.filter((block) => block.type === 'slot') as (Block & { settings: SlotBlock })[]).flatMap((block): Period[] => {
      const from = minutesOf(block.settings.start);
      const to = minutesOf(block.settings.end);
      const day = days.indexOf(clean(block.settings.day));
      if (from === null || to === null || to <= from || day < 0 || !block.settings.title) return [];
      const tone = Number.isFinite(block.settings.tone) ? Number(block.settings.tone) : block.settings.title;
      return [{ key: block.id, blockId: block.id, day, from, to, title: block.settings.title, place: block.settings.place ?? null, live: Boolean(block.settings.live), tone }];
    });
  }
  if (!days.length) return null;
  const end = start + span * 60;

  const slots = periods
    .map((period) => {
      const top = Math.max(period.from, start);
      const bottom = Math.min(period.to, end);
      if (bottom <= top) return null;
      return { ...period, row: (top - start) / 30 + 1, rows: Math.max(1, (bottom - top) / 30) };
    })
    .filter((slot): slot is NonNullable<typeof slot> => slot !== null);

  const hourLabel = new Intl.DateTimeFormat(platform.locale === 'en' ? 'en-GB' : 'ar-EG', { hour: 'numeric', hour12: true, timeZone: 'UTC' });

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} aside={<More label={settings.buttonLabel} href={settings.buttonHref} />} />

      <div className="hsd-week" style={{ '--days': days.length, '--rows': span * 2 } as CSSProperties}>
        <span className="hsd-week__corner" />
        {days.map((day) => (
          <span key={day} className="hsd-week__day">
            {day}
          </span>
        ))}
        <span className="hsd-week__hours">
          {Array.from({ length: span }, (_, index) => (
            <span key={index}>{hourLabel.format(new Date(Date.UTC(2000, 0, 1, start / 60 + index)))}</span>
          ))}
        </span>
        {days.map((day, index) => (
          <span key={day} className="hsd-week__col">
            {slots
              .filter((slot) => slot.day === index)
              .map((slot) => (
                <span
                  key={slot.key}
                  data-academyos-block={slot.blockId ?? undefined}
                  className={cx('hsd-period', 'hsd-period--tint', slot.live && 'hsd-period--live')}
                  style={{ ...subject(slot.tone), gridRow: `${slot.row} / span ${slot.rows}` }}
                >
                  {slot.live ? <Bell live /> : null}
                  <b>{slot.title}</b>
                  {slot.place ? <span>{slot.place}</span> : null}
                </span>
              ))}
          </span>
        ))}
      </div>
    </Section>
  );
}
