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
    ...(settings.background ? { '--nqs-header-bg': settings.background } : {}),
    ...((settings.color || readableOn(settings.background)) ? { '--nqs-header-ink': settings.color || readableOn(settings.background) } : {}),
  } as React.CSSProperties;

  return (
    <header
      className={cx('nqs-header', settings.sticky === false && 'nqs-header--static', settings.background && 'nqs-header--solid', (settings.background || settings.color) && 'nqs-header--inked')}
      style={style}
    >
      <div className={cx('nqs-container nqs-header__inner', `nqs-header__inner--${settings.menuAlign ?? 'center'}`)}>
        {(showLogo || showName) && (
          <Link href="/" className="nqs-header__brand" aria-label={platform.name}>
            {showLogo && (
              <SafeImage
                src={platform.logoUrl}
                alt={platform.name}
                width={size}
                height={size}
                className="nqs-header__logo"
                style={{ inlineSize: size, blockSize: size }}
                fallback={
                  <span className="nqs-header__mark" aria-hidden="true" style={{ inlineSize: size, blockSize: size }}>
                    {initial}
                  </span>
                }
              />
            )}
            {showName && <span>{platform.name}</span>}
          </Link>
        )}

        {items.length > 0 && (
          <nav className="nqs-header__nav" aria-label={menu?.title || m.theme.navigation}>
            {items.map((item) => (
              <NavItem key={`${item.title}-${item.href}`} item={item} />
            ))}
          </nav>
        )}

        {settings.showSearch !== false ? (
          <form action="/courses" method="get" role="search" className="nqs-search">
            <Icon name="search" size={18} />
            <input type="search" name="q" aria-label={m.theme.search} placeholder={m.theme.searchPlaceholder} />
          </form>
        ) : null}

        <div className="nqs-header__end">
          <LocaleSwitch platform={platform} className="nqs-header__locale" />

          {settings.showAccount !== false &&
            (student ? (
              <>
                <NotificationBell />
                <Link href={EXAMS_SLUG} className="nqs-header__exams">
                  {m.common.myExams}
                </Link>
                <Link href="/account" className="nqs-header__me">
                  <SafeImage
                    src={student.avatarUrl}
                    alt=""
                    width={30}
                    height={30}
                    className="nqs-header__me-avatar"
                    fallback={
                      <span className="nqs-header__me-mark" aria-hidden="true">
                        {(student.displayName ?? student.fullname).trim().charAt(0)}
                      </span>
                    }
                  />
                  <span className="nqs-header__me-name">{student.displayName ?? student.fullname}</span>
                </Link>
              </>
            ) : settings.ctaLabel ? (
              <>
                <Link href="/account/login" className="nqs-header__login">
                  {m.theme.signInFull}
                </Link>
                <Link href={settings.ctaHref || '/account/login'} className="nqs-btn nqs-btn--primary nqs-btn--sm nqs-header__cta">
                  {settings.ctaLabel}
                </Link>
              </>
            ) : null)}

          {items.length > 0 && (
            <details className="nqs-header__burger">
              <summary aria-label={m.theme.menu}>
                <Icon name="menu" size={22} />
              </summary>
              <nav className="nqs-header__sheet" aria-label={menu?.title || m.theme.navigation}>
                {items.map((item) => (
                  <div key={`${item.title}-${item.href}`}>
                    <MenuAnchor item={item} className="nqs-header__sheet-link" />
                    {item.children.map((child) => (
                      <MenuAnchor key={`${child.title}-${child.href}`} item={child} className="nqs-header__sheet-child" />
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
    <div className="nqs-header__drop">
      <MenuAnchor item={item} className="nqs-header__drop-trigger">
        <Icon name="chevron" size={14} />
      </MenuAnchor>
      <div className="nqs-header__drop-panel">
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
