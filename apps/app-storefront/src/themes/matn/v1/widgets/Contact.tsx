import type { WidgetProps } from '@/types/theme';
import { getMessages } from '@/lib/i18n';
import { Heading, Section } from './_shared';

interface ContactSettings {
  title?: string;
  subtitle?: string;
  background?: string;
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
}

export function Contact({ settings, platform }: WidgetProps<ContactSettings>) {
  const m = getMessages(platform.locale);
  const items = [
    { label: m.theme.phone, value: settings.phone, ltr: true },
    { label: m.theme.email, value: settings.email, ltr: true },
    { label: m.theme.address, value: settings.address },
    { label: m.theme.hours, value: settings.hours },
  ].filter((item) => item.value);

  if (!items.length) return null;

  return (
    <Section background={settings.background ?? 'surface'}>
      <Heading title={settings.title} subtitle={settings.subtitle} align="center" />

      <div className="mtn-contact">
        {items.map((item) => (
          <div key={item.label} className="mtn-contact__item">
            <p className="mtn-contact__label">{item.label}</p>
            <p className="mtn-contact__value" dir={item.ltr ? 'ltr' : undefined}>
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}
