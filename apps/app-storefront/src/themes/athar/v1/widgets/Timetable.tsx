import type { WidgetProps } from '@/types/theme';
import { WeekBoard, type WeekBoardSettings } from '@/views/schedule/WeekBoard';
import { Action, Heading, Section } from './_shared';

interface TimetableSettings extends WeekBoardSettings {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function Timetable({ settings, blocks, section, platform }: WidgetProps<TimetableSettings>) {
  const board = WeekBoard({ settings, blocks, section, locale: platform.locale });
  if (!board) return null;
  return (
    <Section background={settings.background}>
      <Heading
        eyebrow={settings.eyebrow}
        title={settings.title}
        subtitle={settings.subtitle}
        aside={settings.buttonLabel && settings.buttonHref ? <Action label={settings.buttonLabel} href={settings.buttonHref} variant="ghost" arrow /> : undefined}
      />
      {board}
    </Section>
  );
}
