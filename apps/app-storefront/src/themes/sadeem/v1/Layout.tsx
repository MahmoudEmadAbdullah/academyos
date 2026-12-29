import { NotificationBell } from '@/views/notifications/NotificationBell';
import Link from 'next/link';
import { LocaleSwitch } from '@/components/LocaleSwitch';
import { getMessages, type Messages } from '@/lib/i18n';
import { SafeImage } from '@/components/SafeImage';
import type { LayoutProps } from '@/types/theme';
import { EXAMS_SLUG } from '@/lib/routes';

const nav = (m: Messages) => [
  { href: '/courses', label: m.theme.navCourses },
  { href: '/about', label: m.theme.navAbout },
  { href: '/contact', label: m.theme.navContact },
];

export function Layout({ platform, student, before, after, children }: LayoutProps) {
  return (
    <div className="sdm-root">
      {before === undefined ? <StaticHeader platform={platform} student={student} /> : before}
      <main>{children}</main>
      {after === undefined ? <StaticFooter platform={platform} /> : after}
    </div>
  );
}

function StaticHeader({ platform, student }: Pick<LayoutProps, 'platform' | 'student'>) {
  const m = getMessages(platform.locale);
  const initial = platform.name.trim().charAt(0);
  return (
    <header className="sdm-header">
      <div className="sdm-container sdm-header__inner sdm-header__inner--start">
        <Link href="/" className="sdm-header__brand">
          <SafeImage
            src={platform.logoUrl}
            alt={platform.name}
            width={40}
            height={40}
            className="sdm-header__logo"
            fallback={
              <span className="sdm-header__mark" aria-hidden="true">
                {initial}
              </span>
            }
          />
          <span>{platform.name}</span>
        </Link>
        <nav className="sdm-header__nav">
          {nav(m).map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sdm-header__end">
          <LocaleSwitch platform={platform} className="sdm-header__locale" />
          {student ? (
            <>
              <NotificationBell />
              <Link href={EXAMS_SLUG} className="sdm-header__exams">
                {m.common.myExams}
              </Link>
              <Link href="/account" className="sdm-header__me">
                <SafeImage
                  src={student.avatarUrl}
                  alt=""
                  width={30}
                  height={30}
                  className="sdm-header__me-avatar"
                  fallback={
                    <span className="sdm-header__me-mark" aria-hidden="true">
                      {(student.displayName ?? student.fullname).trim().charAt(0)}
                    </span>
                  }
                />
                <span className="sdm-header__me-name">{student.displayName ?? student.fullname}</span>
              </Link>
            </>
          ) : (
            <Link href="/account/login" className="sdm-btn sdm-btn--primary sdm-btn--sm sdm-header__cta">
              {m.theme.getStarted}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

function StaticFooter({ platform }: Pick<LayoutProps, 'platform'>) {
  const m = getMessages(platform.locale);
  const year = new Date().getFullYear();
  return (
    <footer className="sdm-footer">
      <div className="sdm-container">
        <div className="sdm-footer__grid">
          <div>
            <span className="sdm-footer__name">{platform.name}</span>
            <p className="sdm-footer__note">{m.theme.footerNote}</p>
          </div>
          <div>
            <h2 className="sdm-footer__title">{m.theme.footerPlatform}</h2>
            <nav className="sdm-footer__links">
              {nav(m).map((item) => (
                <Link key={item.href} href={item.href}>
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div>
            <h2 className="sdm-footer__title">{m.theme.footerAccount}</h2>
            <nav className="sdm-footer__links">
              <Link href="/account/login">{m.theme.signInFull}</Link>
              <Link href="/account">{m.common.account}</Link>
            </nav>
          </div>
        </div>
        <div className="sdm-footer__bar">
          <span>
            © {year} {platform.name}
          </span>
          {!!platform.legalPages?.length && (
            <nav className="sdm-footer__legal" aria-label={m.legal.links}>
              {platform.legalPages.map((link) => (
                <Link key={link.key} href={link.href}>
                  {link.title}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
