import Link from 'next/link';
import { SafeImage } from '@/components/SafeImage';
import { getMessages } from '@/lib/i18n';
import type { MenuLink, PaymentBadge, PlatformSummary, ResolvedMenu } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Icon, type IconName } from './_icons';
import { readableOn } from './_shared';
import { MenuAnchor } from './SiteHeader';

export interface FooterSettings {
  showLogo?: boolean;
  description?: string;
  menu1Title?: string;
  menu2Title?: string;
  showContact?: boolean;
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  showSocial?: boolean;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
  x?: string;
  linkedin?: string;
  telegram?: string;
  showLegal?: boolean;
  copyright?: string;
  background?: string;
  color?: string;
}

const SOCIAL: { key: keyof FooterSettings; icon: IconName; label: string }[] = [
  { key: 'facebook', icon: 'facebook', label: 'Facebook' },
  { key: 'instagram', icon: 'instagram', label: 'Instagram' },
  { key: 'youtube', icon: 'youtube', label: 'YouTube' },
  { key: 'tiktok', icon: 'tiktok', label: 'TikTok' },
  { key: 'x', icon: 'x', label: 'X' },
  { key: 'linkedin', icon: 'linkedin', label: 'LinkedIn' },
  { key: 'telegram', icon: 'telegram', label: 'Telegram' },
];

interface FooterColumn {
  title?: string;
  key: string;
  items: MenuLink[];
}

export function SiteFooter({ section, settings, platform }: WidgetProps<FooterSettings>) {
  const resolved = section.resolved ?? {};
  const columns = [
    { title: settings.menu1Title, menu: resolved.menu1 as ResolvedMenu | null | undefined },
    { title: settings.menu2Title, menu: resolved.menu2 as ResolvedMenu | null | undefined },
  ]
    .filter((column) => column.menu?.items.length)
    .map((column) => ({
      key: column.menu?.handle ?? '',
      title: column.title || column.menu?.title,
      items: (column.menu?.items ?? []).flatMap((item) => [item, ...item.children]),
    }));

  return (
    <FooterBar
      platform={platform}
      settings={settings}
      columns={columns}
      payments={(resolved.showPayments as PaymentBadge[] | undefined) ?? []}
    />
  );
}

export function FooterBar({
  platform,
  settings,
  columns,
  payments = [],
}: {
  platform: PlatformSummary;
  settings: FooterSettings;
  columns: FooterColumn[];
  payments?: PaymentBadge[];
}) {
  const m = getMessages(platform.locale);
  const social = settings.showSocial !== false ? SOCIAL.filter((item) => settings[item.key]) : [];
  const whatsapp = settings.whatsapp?.replace(/\D/g, '');
  const contact: { icon: IconName; label: string; href: string | null; ltr: boolean }[] = [];
  if (settings.showContact !== false) {
    if (settings.phone) contact.push({ icon: 'phone', label: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}`, ltr: true });
    if (whatsapp) contact.push({ icon: 'whatsapp', label: settings.whatsapp as string, href: `https://wa.me/${whatsapp}`, ltr: true });
    if (settings.email) contact.push({ icon: 'mail', label: settings.email, href: `mailto:${settings.email}`, ltr: true });
    if (settings.address) contact.push({ icon: 'pin', label: settings.address, href: null, ltr: false });
  }

  const ink = settings.color || readableOn(settings.background);
  const style = {
    ...(settings.background ? { '--rwq-footer-bg': settings.background } : {}),
    ...(ink ? { '--rwq-footer-ink': ink } : {}),
  } as React.CSSProperties;
  const year = new Date().getFullYear();

  return (
    <footer className={settings.background || settings.color ? 'rwq-footer rwq-footer--custom' : 'rwq-footer'} style={style}>
      <div className="rwq-footer__glow" aria-hidden="true" />
      <div className="rwq-container">
        <div className="rwq-footer__top">
          <div className="rwq-footer__brand">
            <div className="rwq-footer__name">
              {settings.showLogo !== false && (
                <SafeImage src={platform.logoUrl} alt="" width={36} height={36} className="rwq-footer__logo" fallback={null} />
              )}
              <span>{platform.name}</span>
            </div>
            {settings.description && <p className="rwq-footer__note">{settings.description}</p>}

            {social.length > 0 && (
              <div className="rwq-footer__social">
                {social.map((item) => (
                  <a key={item.key} href={settings[item.key] as string} target="_blank" rel="noopener noreferrer" aria-label={item.label}>
                    <Icon name={item.icon} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {(columns.length > 0 || contact.length > 0) && (
            <div className="rwq-footer__cols" style={{ '--cols': columns.length + (contact.length ? 1 : 0) } as React.CSSProperties}>
              {columns.map((column) => (
                <div key={column.key}>
                  <h2 className="rwq-footer__title">{column.title}</h2>
                  <nav className="rwq-footer__links">
                    {column.items.map((item) => (
                      <MenuAnchor key={`${item.title}-${item.href}`} item={item} />
                    ))}
                  </nav>
                </div>
              ))}

              {contact.length > 0 && (
                <div>
                  <h2 className="rwq-footer__title">{m.theme.contactUs}</h2>
                  <ul className="rwq-footer__contact">
                    {contact.map((item) => (
                      <li key={item.icon}>
                        <Icon name={item.icon} size={16} />
                        {item.href ? (
                          <a href={item.href} dir={item.ltr ? 'ltr' : undefined}>
                            {item.label}
                          </a>
                        ) : (
                          <span>{item.label}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rwq-footer__word" aria-hidden="true">
          {platform.name}
        </div>

        <div className="rwq-footer__bar">
          <span>{settings.copyright?.trim() || m.theme.rights(year, platform.name)}</span>
          {settings.showLegal !== false && !!platform.legalPages?.length && (
            <nav className="rwq-footer__legal" aria-label={m.legal.links}>
              {platform.legalPages.map((link) => (
                <Link key={link.key} href={link.href}>
                  {link.title}
                </Link>
              ))}
            </nav>
          )}
          {payments.length > 0 && (
            <ul className="rwq-footer__payments" aria-label={m.theme.paymentMethods}>
              {payments.map((method) => (
                <li key={method.key} title={method.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={method.logo} alt={method.name} width={34} height={34} loading="lazy" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </footer>
  );
}
