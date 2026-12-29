import type { Block, Section } from '@/types/platform';

interface LiveSlot {
  weekday: number;
  start: string;
  end: string;
  title: string;
  place: string | null;
}

interface SlotBlock {
  day?: string;
  start?: string;
  end?: string;
  title?: string;
  place?: string;
}

export interface WeekBoardSettings {
  schedule?: boolean;
  days?: string;
}

const WEEK = [6, 0, 1, 2, 3, 4, 5];
const clean = (value?: string) => (value ?? '').trim().replace(/\s+/g, ' ');
const LATIN = (value: string) => value.replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
const minutesOf = (value?: string): number | null => {
  const match = LATIN(value ?? '').trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null;
};

interface Item {
  key: string;
  blockId: string | null;
  from: number;
  to: number;
  title: string;
  place: string | null;
}

export function WeekBoard({
  settings,
  blocks,
  section,
  locale,
}: {
  settings: WeekBoardSettings;
  blocks: Block[];
  section: Section;
  locale: string;
}) {
  const tag = locale === 'en' ? 'en-GB' : 'ar-EG';
  const live = settings.schedule === false ? [] : ((section.resolved?.schedule as LiveSlot[] | undefined) ?? []);
  const dayName = new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' });
  const time = new Intl.DateTimeFormat(tag, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
  const label = (minutes: number) => time.format(new Date(Date.UTC(2000, 0, 1, 0, minutes)));

  let days: { name: string; items: Item[] }[];
  if (live.length) {
    days = WEEK.filter((day) => live.some((slot) => slot.weekday === day)).map((day) => ({
      name: dayName.format(new Date(Date.UTC(2026, 10, 15 + day))),
      items: live.flatMap((slot, index): Item[] => {
        const from = minutesOf(slot.start);
        const to = minutesOf(slot.end);
        if (slot.weekday !== day || from === null || to === null || to <= from) return [];
        return [{ key: `live-${index}`, blockId: null, from, to, title: slot.title, place: slot.place }];
      }),
    }));
  } else {
    const names = (settings.days ?? '').split(/[,\u060C]/).map(clean).filter(Boolean).slice(0, 7);
    const slots = blocks.filter((block) => block.type === 'slot') as (Block & { settings: SlotBlock })[];
    days = names.map((name) => ({
      name,
      items: slots.flatMap((block): Item[] => {
        const from = minutesOf(block.settings.start);
        const to = minutesOf(block.settings.end);
        if (clean(block.settings.day) !== name || from === null || to === null || to <= from || !block.settings.title) return [];
        return [{ key: block.id, blockId: block.id, from, to, title: block.settings.title, place: block.settings.place ?? null }];
      }),
    }));
  }
  days = days.map((day) => ({ ...day, items: [...day.items].sort((a, b) => a.from - b.from) })).filter((day) => day.items.length);
  if (!days.length) return null;

  return (
    <ol className="sc-week" style={{ '--days': days.length } as React.CSSProperties}>
      {days.map((day) => (
        <li key={day.name} className="sc-week__day">
          <h3>{day.name}</h3>
          <ul>
            {day.items.map((item) => (
              <li key={item.key} className="sc-week__slot" data-academyos-block={item.blockId ?? undefined}>
                <time>
                  {label(item.from)} <span aria-hidden="true">—</span> {label(item.to)}
                </time>
                <b>{item.title}</b>
                {item.place ? <small>{item.place}</small> : null}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
