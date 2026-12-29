import { NotificationBell } from '@/views/notifications/NotificationBell';
import Link from 'next/link';
import { getMessages } from '@/lib/i18n';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { SafeImage } from '@/components/SafeImage';
import type { MenuLink, ResolvedMenu } from '@/types/platform';
import type { WidgetProps } from '@/types/theme';
import { cx, readableOn } from './_shared';
import { Icon } from './_icons';
import { EXAMS_SLUG } from '@/lib/routes';

interface HeaderSettings {
  showSearch?: boolean;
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

const LOGO = { sm: 30, md: 40, lg: 48 } as const;

export function SiteHeader({ section, settings, platform, student }: WidgetProps<HeaderSettings>) {
  const m = getMessages(platform.locale);
  const menu = section.resolved?.menu as ResolvedMenu | null | undefined;
  const items = menu?.items ?? [];
  const size = LOGO[settings.logoSize ?? 'md'];
  const initial = platform.name.trim().charAt(0);
  const showLogo = settings.showLogo !== false;
  const showName = settings.showName !== false;

  const style = {
    ...(settings.background ? { '--atr-header-bg': settings.background } : {}),
    ...((settings.color || readableOn(settings.background)) ? { '--atr-header-ink': settings.color || readableOn(settings.background) } : {}),
  } as React.CSSProperties;

  return (
    <header
      className={cx('atr-header', settings.sticky === false && 'atr-header--static', settings.background && 'atr-header--solid', (settings.background || settings.color) && 'atr-header--inked')}
      style={style}
    >
      <div className={cx('atr-container atr-header__inner', `atr-header__inner--${settings.menuAlign ?? 'center'}`)}>
        {(showLogo || showName) && (
          <Link href="/" className="atr-header__brand" aria-label={platform.name}>
            {showLogo && (
              <SafeImage
                src={platform.logoUrl}
                alt={platform.name}
                width={size}
                height={size}
                className="atr-header__logo"
                style={{ inlineSize: size, blockSize: size }}
                fallback={
                  <span className="atr-header__mark" aria-hidden="true" style={{ inlineSize: size, blockSize: size }}>
                    {initial}
                  </span>
                }
              />
            )}
            {showName && <span>{platform.name}</span>}
          </Link>
        )}

        {items.length > 0 && (
          <nav className="atr-header__nav" aria-label={menu?.title || m.theme.navigation}>
            {items.map((item) => (
              <NavItem key={`${item.title}-${item.href}`} item={item} />
            ))}
          </nav>
        )}

        {settings.showSearch !== false ? (
          <form action="/courses" method="get" role="search" className="atr-search">
            <Icon name="search" size={18} />
            <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
          </form>
        ) : null}

        <div className="atr-header__end">
          <LocaleSwitch platform={platform} className="atr-header__locale" />

          {settings.showAccount !== false &&
            (student ? (
              <>
                <NotificationBell />
                <Link href={EXAMS_SLUG} className="atr-header__exams">
                  {m.common.myExams}
                </Link>
                <Link href="/account" className="atr-header__me">
                  <SafeImage
                    src={student.avatarUrl}
                    alt=""
                    width={30}
                    height={30}
                    className="atr-header__me-avatar"
                    fallback={
                      <span className="atr-header__me-mark" aria-hidden="true">
                        {(student.displayName ?? student.fullname).trim().charAt(0)}
                      </span>
                    }
                  />
                  <span className="atr-header__me-name">{student.displayName ?? student.fullname}</span>
                </Link>
              </>
            ) : settings.ctaLabel ? (
              <>
                <Link href="/account/login" className="atr-header__login">
                  {m.theme.signInFull}
                </Link>
                <Link href={settings.ctaHref || '/account/login'} className="atr-btn atr-btn--primary atr-btn--sm atr-header__cta">
                  {settings.ctaLabel}
                </Link>
              </>
            ) : null)}

          {items.length > 0 && (
            <details className="atr-header__burger">
              <summary aria-label={m.theme.menu}>
                <Icon name="menu" size={22} />
              </summary>
              <nav className="atr-header__sheet" aria-label={menu?.title || m.theme.navigation}>
                {items.map((item) => (
                  <div key={`${item.title}-${item.href}`}>
                    <MenuAnchor item={item} className="atr-header__sheet-link" />
                    {item.children.map((child) => (
                      <MenuAnchor key={`${child.title}-${child.href}`} item={child} className="atr-header__sheet-child" />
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
    <div className="atr-header__drop">
      <MenuAnchor item={item} className="atr-header__drop-trigger">
        <Icon name="chevron" size={14} />
      </MenuAnchor>
      <div className="atr-header__drop-panel">
        {item.children.map((child) => (
          <MenuAnchor key={`${child.title}-${child.href}`} item={child} />
        ))}
      </div>
    </div>
  );
}

function MenuAnchor({ item, className, children }: { item: MenuLink; className?: string; children?: React.ReactNode }) {
  const external = /^(https?:|mailto:|tel:)/.test(item.href);
  const props = item.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};

  return external ? (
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
