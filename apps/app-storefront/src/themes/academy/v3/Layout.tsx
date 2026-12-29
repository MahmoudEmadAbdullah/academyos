import { getMessages, type Messages } from '@/lib/i18n';
import type { MenuLink } from '@/types/platform';
import type { LayoutProps } from '@/types/theme';
import { FooterBar } from './widgets/SiteFooter';
import { HeaderBar } from './widgets/SiteHeader';

const link = (href: string, title: string): MenuLink => ({ href, title, newTab: false, children: [] });

const nav = (m: Messages) => [link('/courses', m.theme.navCourses), link('/about', m.theme.navAbout), link('/contact', m.theme.navContact)];

export function Layout({ platform, student, before, after, children }: LayoutProps) {
  const m = getMessages(platform.locale);

  return (
    <div className="acd-root">
      {before === undefined ? (
        <HeaderBar platform={platform} student={student} items={nav(m)} settings={{ ctaLabel: m.theme.getStarted }} />
      ) : (
        before
      )}
      <main>{children}</main>
      {after === undefined ? (
        <FooterBar
          platform={platform}
          settings={{ description: m.theme.footerNote }}
          columns={[
            { key: 'platform', title: m.theme.footerPlatform, items: nav(m) },
            {
              key: 'account',
              title: m.theme.footerAccount,
              items: [link('/account/login', m.theme.signIn), link('/account', m.common.account)],
            },
          ]}
        />
      ) : (
        after
      )}
    </div>
  );
}
