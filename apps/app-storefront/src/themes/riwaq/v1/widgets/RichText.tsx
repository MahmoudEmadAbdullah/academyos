import type { WidgetProps } from '@/types/theme';
import { Heading, Paragraphs, Section, cx } from './_shared';

interface RichTextSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  body?: string;
  background?: string;
  align?: string;
}

export function RichText({ settings }: WidgetProps<RichTextSettings>) {
  if (!settings.body && !settings.title) return null;

  return (
    <Section background={settings.background}>
      <div className={cx('rwq-rich', settings.align === 'center' && 'rwq-rich--center')}>
        <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} align={settings.align} />
        <div className="rwq-prose">
          <Paragraphs text={settings.body} />
        </div>
      </div>
    </Section>
  );
}
