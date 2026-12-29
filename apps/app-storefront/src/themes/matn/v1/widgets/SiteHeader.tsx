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
    ...(settings.background ? { '--mtn-header-bg': settings.background } : {}),
    ...((settings.color || readableOn(settings.background)) ? { '--mtn-header-ink': settings.color || readableOn(settings.background) } : {}),
  } as React.CSSProperties;

  return (
    <header
      className={cx('mtn-header', settings.sticky === false && 'mtn-header--static', settings.background && 'mtn-header--solid', (settings.background || settings.color) && 'mtn-header--inked')}
      style={style}
    >
      <div className={cx('mtn-container mtn-header__inner', `mtn-header__inner--${settings.menuAlign ?? 'center'}`)}>
        {(showLogo || showName) && (
          <Link href="/" className="mtn-header__brand" aria-label={platform.name}>
            {showLogo && (
              <SafeImage
                src={platform.logoUrl}
                alt={platform.name}
                width={size}
                height={size}
                className="mtn-header__logo"
                style={{ inlineSize: size, blockSize: size }}
                fallback={
                  <span className="mtn-header__mark" aria-hidden="true" style={{ inlineSize: size, blockSize: size }}>
                    {initial}
                  </span>
                }
              />
            )}
            {showName && <span>{platform.name}</span>}
          </Link>
        )}

        {items.length > 0 && (
          <nav className="mtn-header__nav" aria-label={menu?.title || m.theme.navigation}>
            {items.map((item) => (
              <NavItem key={`${item.title}-${item.href}`} item={item} />
            ))}
          </nav>
        )}

        {settings.showSearch !== false ? (
          <form action="/courses" method="get" role="search" className="mtn-search">
            <Icon name="search" size={18} />
            <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
          </form>
        ) : null}

        <div className="mtn-header__end">
          <LocaleSwitch platform={platform} className="mtn-header__locale" />

          {settings.showAccount !== false &&
            (student ? (
              <>
                <NotificationBell />
                <Link href={EXAMS_SLUG} className="mtn-header__exams">
                  {m.common.myExams}
                </Link>
                <Link href="/account" className="mtn-header__me">
                  <SafeImage
                    src={student.avatarUrl}
                    alt=""
                    width={30}
                    height={30}
                    className="mtn-header__me-avatar"
                    fallback={
                      <span className="mtn-header__me-mark" aria-hidden="true">
                        {(student.displayName ?? student.fullname).trim().charAt(0)}
                      </span>
                    }
                  />
                  <span className="mtn-header__me-name">{student.displayName ?? student.fullname}</span>
                </Link>
              </>
            ) : settings.ctaLabel ? (
              <>
                <Link href="/account/login" className="mtn-header__login">
                  {m.theme.signInFull}
                </Link>
                <Link href={settings.ctaHref || '/account/login'} className="mtn-btn mtn-btn--primary mtn-btn--sm mtn-header__cta">
                  {settings.ctaLabel}
                </Link>
              </>
            ) : null)}

          {items.length > 0 && (
            <details className="mtn-header__burger">
              <summary aria-label={m.theme.menu}>
                <Icon name="menu" size={22} />
              </summary>
              <nav className="mtn-header__sheet" aria-label={menu?.title || m.theme.navigation}>
                {items.map((item) => (
                  <div key={`${item.title}-${item.href}`}>
                    <MenuAnchor item={item} className="mtn-header__sheet-link" />
                    {item.children.map((child) => (
                      <MenuAnchor key={`${child.title}-${child.href}`} item={child} className="mtn-header__sheet-child" />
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
    <div className="mtn-header__drop">
      <MenuAnchor item={item} className="mtn-header__drop-trigger">
        <Icon name="chevron" size={14} />
      </MenuAnchor>
      <div className="mtn-header__drop-panel">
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
