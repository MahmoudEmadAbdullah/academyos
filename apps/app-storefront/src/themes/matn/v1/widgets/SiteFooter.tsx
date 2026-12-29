import Link from 'next/link';
import { getMessages } from '@/lib/i18n';
import { SafeImage } from '@/components/SafeImage';
import type { MenuLink, PaymentBadge, ResolvedMenu } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { readableOn } from './_shared';
import { Icon, type IconName } from './_icons';

interface FooterSettings {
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

export function SiteFooter({ section, settings, platform }: WidgetProps<FooterSettings>) {
  const m = getMessages(platform.locale);
  const resolved = section.resolved ?? {};
  const menus = [
    { title: settings.menu1Title, menu: resolved.menu1 as ResolvedMenu | null | undefined },
    { title: settings.menu2Title, menu: resolved.menu2 as ResolvedMenu | null | undefined },
  ].filter((column) => column.menu?.items.length);
  const payments = (resolved.showPayments as PaymentBadge[] | undefined) ?? [];
  const social = settings.showSocial !== false ? SOCIAL.filter((item) => settings[item.key]) : [];
  const whatsapp = settings.whatsapp?.replace(/\D/g, '');
  const contact: { icon: IconName; label: string; href: string | null; ltr: boolean }[] = [];
  if (settings.showContact !== false) {
    if (settings.phone) contact.push({ icon: 'phone', label: settings.phone, href: `tel:${settings.phone.replace(/\s/g, '')}`, ltr: true });
    if (whatsapp) contact.push({ icon: 'whatsapp', label: settings.whatsapp as string, href: `https://wa.me/${whatsapp}`, ltr: true });
    if (settings.email) contact.push({ icon: 'mail', label: settings.email, href: `mailto:${settings.email}`, ltr: true });
    if (settings.address) contact.push({ icon: 'pin', label: settings.address, href: null, ltr: false });
  }

  const year = new Date().getFullYear();
  const style = {
    ...(settings.background ? { '--mtn-footer-bg': settings.background } : {}),
    ...((settings.color || readableOn(settings.background)) ? { '--mtn-footer-ink': settings.color || readableOn(settings.background) } : {}),
  } as React.CSSProperties;

  return (
    <footer className={settings.background || settings.color ? 'mtn-footer mtn-footer--custom' : 'mtn-footer'} style={style}>
      <div className="mtn-container">
        <div className="mtn-footer__grid" style={{ '--footer-cols': 1 + menus.length + (contact.length ? 1 : 0) } as React.CSSProperties}>
          <div>
            <div className="mtn-footer__brand">
              {settings.showLogo !== false && (
                <SafeImage src={platform.logoUrl} alt="" width={36} height={36} className="mtn-footer__logo" fallback={null} />
              )}
              <span className="mtn-footer__name">{platform.name}</span>
            </div>
            {settings.description && <p className="mtn-footer__note">{settings.description}</p>}

            {social.length > 0 && (
              <div className="mtn-footer__social">
                {social.map((item) => (
                  <a key={item.key} href={settings[item.key] as string} target="_blank" rel="noopener noreferrer" aria-label={item.label}>
                    <Icon name={item.icon} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {menus.map((column) => (
            <div key={column.menu?.handle}>
              <h2 className="mtn-footer__title">{column.title || column.menu?.title}</h2>
              <nav className="mtn-footer__links">
                {column.menu?.items.flatMap((item) => [item, ...item.children]).map((item) => (
                  <FooterLink key={`${item.title}-${item.href}`} item={item} />
                ))}
              </nav>
            </div>
          ))}

          {contact.length > 0 && (
            <div>
              <h2 className="mtn-footer__title">{m.theme.contactUs}</h2>
              <ul className="mtn-footer__contact">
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

        <div className="mtn-footer__bar">
          <span>{settings.copyright?.trim() || `© ${year} ${platform.name}`}</span>
          {settings.showLegal !== false && !!platform.legalPages?.length && (
            <nav className="mtn-footer__legal" aria-label={m.legal.links}>
              {platform.legalPages.map((link) => (
                <Link key={link.key} href={link.href}>
                  {link.title}
                </Link>
              ))}
            </nav>
          )}
          {payments.length > 0 && (
            <ul className="mtn-footer__payments" aria-label={m.theme.paymentMethods}>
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

function FooterLink({ item }: { item: MenuLink }) {
  const props = item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
  return /^(https?:|mailto:|tel:)/.test(item.href) ? (
    <a href={item.href} {...props}>
      {item.title}
    </a>
  ) : (
    <Link href={item.href} {...props}>
      {item.title}
    </Link>
  );
}
