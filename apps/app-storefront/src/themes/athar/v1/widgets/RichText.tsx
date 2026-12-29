import type { WidgetProps } from '@/types/theme';
import { Heading, Paragraphs, Section } from './_shared';

interface RichTextSettings {
  title?: string;
  subtitle?: string;
  body?: string;
  background?: string;
  align?: string;
}

export function RichText({ settings }: WidgetProps<RichTextSettings>) {
  if (!settings.body && !settings.title) return null;

  return (
    <Section background={settings.background}>
      <Heading title={settings.title} subtitle={settings.subtitle} align={settings.align} />

      <div className="atr-rich">
        <Paragraphs text={settings.body} />
      </div>
    </Section>
  );
}
