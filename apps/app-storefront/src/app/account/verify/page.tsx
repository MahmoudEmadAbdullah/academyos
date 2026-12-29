import { Tracker } from '@/components/Tracker';
import { ColorModeScript } from '@/components/ColorMode';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { groupSlots } from '@/components/GroupSlots';
import { SectionRenderer } from '@/components/SectionRenderer';
import { tokensToCssVars } from '@/lib/design-tokens';
import { fontVariables } from '@/lib/fonts';
import { getPage } from '@/lib/page-data';
import { readStudent } from '@/lib/student-session';
import { loadLayout } from '@/themes/registry';
import { ACCOUNT_LOGIN_SLUG, ACCOUNT_PAGE_SLUG } from '@/lib/routes';
import { AuthPanel } from '../auth-panel';
import { authRequest } from '../auth-request';
import { readPending } from '../actions';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('verify');

export const dynamic = 'force-dynamic';

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ e?: string; sent?: string }>;
}) {
  if (await readStudent()) redirect('/account');

  const pending = await readPending();
  if (!pending) redirect(ACCOUNT_LOGIN_SLUG);

  const { e, sent } = await searchParams;

  Object.assign(authRequest(), {
    step: 'code' as const,
    email: pending.email,
    error: e,
    resent: sent === '1',
  });

  const rendered = await getPage(ACCOUNT_PAGE_SLUG, {}).catch(() => getPage('/', {}));
  const { platform, theme, page } = rendered;

  const layout = await loadLayout(theme.layoutKey, theme.layoutVersion);
  const { Layout } = layout;

  const authored = page.slug === ACCOUNT_PAGE_SLUG ? page.sections : [];

  return (
    <html
      lang={platform.locale}
      dir={platform.direction}
      className={fontVariables}
      style={tokensToCssVars(layout.defaultTokens, theme.designTokens)}
      suppressHydrationWarning
    >
      <body>
        <ColorModeScript />
        <Layout platform={platform} {...groupSlots({ rendered, layout, platform })}>
          {authored.length > 0 ? (
            <SectionRenderer sections={authored} theme={layout} platform={platform} />
          ) : (
            <div className="sc-account">
              <div className="sc-account__card">
                <AuthPanel />
              </div>
            </div>
          )}
        </Layout>
        <Tracker locale={platform.locale} />
      </body>
    </html>
  );
}
