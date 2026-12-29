import type { WidgetProps } from '@/types/theme';
import { Action, Section } from './_shared';

interface BannerSettings {
  text?: string;
  buttonLabel?: string;
  buttonHref?: string;
  background?: string;
}

export function Banner({ settings }: WidgetProps<BannerSettings>) {
  if (!settings.text) return null;

  return (
    <Section background={settings.background} className="rwq-section--tight">
      <div className="rwq-banner">
        <p>{settings.text}</p>
        <Action label={settings.buttonLabel} href={settings.buttonHref} arrow />
      </div>
    </Section>
  );
}
