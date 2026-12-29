import { getMessages } from '@/lib/i18n';
import type { WidgetProps } from '@/types/theme';
import { Icon, type IconName } from './_icons';
import { Arrow, Heading, Section } from './_shared';

interface ContactSettings {
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  background?: string;
  phone?: string;
  email?: string;
  address?: string;
  hours?: string;
}

export function Contact({ settings, platform }: WidgetProps<ContactSettings>) {
  const m = getMessages(platform.locale);
  const channels: { icon: IconName; label: string; value: string; href?: string; action?: string; ltr?: boolean }[] = [];
  if (settings.phone)
    channels.push({ icon: 'phone', label: m.theme.phone, value: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}`, ltr: true });
  if (settings.email) channels.push({ icon: 'mail', label: m.theme.email, value: settings.email, href: `mailto:${settings.email}`, ltr: true });
  if (settings.address)
    channels.push({
      icon: 'pin',
      label: m.theme.address,
      value: settings.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`,
      action: m.theme.map,
    });

  if (!channels.length && !settings.hours) return null;

  return (
    <Section background={settings.background}>
      <Heading eyebrow={settings.eyebrow} title={settings.title} subtitle={settings.subtitle} />
      <div className={settings.hours ? 'acd-contact' : 'acd-contact acd-contact--solo'}>
        {channels.length > 0 && (
          <div className="acd-contact__cards">
            {channels.map((item) => (
              <a
                key={item.icon}
                className="acd-channel"
                href={item.href}
                {...(item.icon === 'pin' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              >
                <Icon name={item.icon} size={26} />
                <span className="acd-channel__label">{item.label}</span>
                <b dir={item.ltr ? 'ltr' : undefined}>{item.value}</b>
                {item.action ? (
                  <span className="acd-channel__go">
                    {item.action}
                    <Arrow size={14} />
                  </span>
                ) : null}
              </a>
            ))}
          </div>
        )}

        {settings.hours && (
          <aside className="acd-contact__panel">
            <div className="acd-glow acd-contact__glow" aria-hidden="true" />
            <Icon name="clock" size={30} />
            <span className="acd-contact__label">{m.theme.hours}</span>
            <p className="acd-contact__hours">{settings.hours}</p>
          </aside>
        )}
      </div>
    </Section>
  );
}
