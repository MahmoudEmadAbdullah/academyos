import { NotificationBell } from '@/views/notifications/NotificationBell';
import Link from 'next/link';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { SafeImage } from '@/components/SafeImage';
import { getMessages } from '@/lib/i18n';
import { EXAMS_SLUG } from '@/lib/routes';
import type { MenuLink, PlatformSummary, ResolvedMenu, StudentSummary } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { Icon } from './_icons';
import { cx, initial, readableOn } from './_shared';

export interface HeaderSettings {
  showLogo?: boolean;
  showName?: boolean;
  logoSize?: 'sm' | 'md' | 'lg';
  menuAlign?: 'start' | 'center' | 'end';
  sticky?: boolean;
  showAccount?: boolean;
  ctaLabel?: string;
  ctaHref?: string;
  background?: string;
  color?: string;
}

const LOGO = { sm: 28, md: 34, lg: 44 } as const;

export function SiteHeader({ section, settings, platform, student }: WidgetProps<HeaderSettings>) {
  const menu = section.resolved?.menu as ResolvedMenu | null | undefined;
  return <HeaderBar platform={platform} student={student} items={menu?.items ?? []} menuTitle={menu?.title} settings={settings} />;
}

export function HeaderBar({
  platform,
  student,
  items,
  menuTitle,
  settings,
}: {
  platform: PlatformSummary;
  student?: StudentSummary | null;
  items: MenuLink[];
  menuTitle?: string;
  settings: HeaderSettings;
}) {
  const m = getMessages(platform.locale);
  const size = LOGO[settings.logoSize ?? 'md'];
  const showLogo = settings.showLogo !== false;
  const showName = settings.showName !== false;
  const ink = settings.color || readableOn(settings.background);

  const style = {
    ...(settings.background ? { '--acd-header-bg': settings.background } : {}),
    ...(ink ? { '--acd-header-ink': ink } : {}),
  } as React.CSSProperties;

  return (
    <header
      className={cx('acd-header', settings.sticky === false && 'acd-header--static', (settings.background || settings.color) && 'acd-header--custom')}
      style={style}
    >
      <div className={cx('acd-container acd-header__inner', `acd-header__inner--${settings.menuAlign ?? 'center'}`)}>
        {(showLogo || showName) && (
          <Link href="/" className="acd-header__brand" aria-label={platform.name}>
            {showLogo && (
              <SafeImage
                src={platform.logoUrl}
                alt={platform.name}
                width={size}
                height={size}
                className="acd-header__logo"
                style={{ inlineSize: size, blockSize: size }}
                fallback={
                  <span className="acd-header__mark" aria-hidden="true" style={{ inlineSize: size, blockSize: size }}>
                    {initial(platform.name)}
                  </span>
                }
              />
            )}
            {showName && <span>{platform.name}</span>}
          </Link>
        )}

        {items.length > 0 && (
          <nav className="acd-header__nav" aria-label={menuTitle || m.theme.navigation}>
            {items.map((item) => (
              <NavItem key={`${item.title}-${item.href}`} item={item} />
            ))}
          </nav>
        )}

        <div className="acd-header__end">
          <LocaleSwitch platform={platform} className="acd-header__locale" />

          {settings.showAccount !== false &&
            (student ? (
              <>
                <NotificationBell />
                <Link href={EXAMS_SLUG} className="acd-header__link">
                  {m.common.myExams}
                </Link>
                <Link href="/account" className="acd-header__me">
                  <SafeImage
                    src={student.avatarUrl}
                    alt=""
                    width={30}
                    height={30}
                    className="acd-header__me-avatar"
                    fallback={
                      <span className="acd-header__me-avatar" aria-hidden="true">
                        {initial(student.displayName ?? student.fullname)}
                      </span>
                    }
                  />
                  <span className="acd-header__me-name">{student.displayName ?? student.fullname}</span>
                </Link>
              </>
            ) : settings.ctaLabel ? (
              <Link href={settings.ctaHref || '/account/login'} className="acd-btn acd-btn--ink acd-btn--sm acd-header__cta">
                {settings.ctaLabel}
              </Link>
            ) : null)}

          {items.length > 0 && (
            <details className="acd-header__burger">
              <summary aria-label={m.theme.menu}>
                <Icon name="menu" size={22} />
              </summary>
              <nav className="acd-header__sheet" aria-label={menuTitle || m.theme.navigation}>
                {items.map((item) => (
                  <div key={`${item.title}-${item.href}`}>
                    <MenuAnchor item={item} className="acd-header__sheet-link" />
                    {item.children.map((child) => (
                      <MenuAnchor key={`${child.title}-${child.href}`} item={child} className="acd-header__sheet-child" />
                    ))}
                  </div>
                ))}
              </nav>
            </details>
          )}
        </div>
      </div>
    </header>
  );
}

function NavItem({ item }: { item: MenuLink }) {
  if (!item.children.length) return <MenuAnchor item={item} />;

  return (
    <div className="acd-header__drop">
      <MenuAnchor item={item} className="acd-header__drop-trigger">
        <Icon name="chevron" size={14} />
      </MenuAnchor>
      <div className="acd-header__drop-panel">
        {item.children.map((child) => (
          <MenuAnchor key={`${child.title}-${child.href}`} item={child} />
        ))}
      </div>
    </div>
  );
}

export function MenuAnchor({ item, className, children }: { item: MenuLink; className?: string; children?: React.ReactNode }) {
  const props = item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

  return /^(https?:|mailto:|tel:)/.test(item.href) ? (
    <a href={item.href} className={className} {...props}>
      {item.title}
      {children}
    </a>
  ) : (
    <Link href={item.href} className={className} {...props}>
      {item.title}
      {children}
    </Link>
  );
}
