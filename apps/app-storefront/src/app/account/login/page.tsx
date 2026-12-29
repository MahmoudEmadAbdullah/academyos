import { Tracker } from '@/components/Tracker';
import { ColorModeScript } from '@/components/ColorMode';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { groupSlots } from '@/components/GroupSlots';
import { SectionRenderer } from '@/components/SectionRenderer';
import { PreviewBridge } from '@/components/PreviewBridge';
import { PreviewExpired } from '@/components/PreviewExpired';
import { tokensToCssVars } from '@/lib/design-tokens';
import { env } from '@/lib/env';
import { fontVariables } from '@/lib/fonts';
import { getPage, PreviewExpiredError, type PageRequest } from '@/lib/page-data';
import { readStudent } from '@/lib/student-session';
import { loadLayout } from '@/themes/registry';
import { ACCOUNT_PAGE_SLUG, ACCOUNT_VERIFY_SLUG, isInternalPath } from '@/lib/routes';
import { AuthPanel } from '../auth-panel';
import { authRequest } from '../auth-request';
import { readPending } from '../actions';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('login');

export const dynamic = 'force-dynamic';

async function loadAccountPage(request: PageRequest) {
  try {
    return await getPage(ACCOUNT_PAGE_SLUG, request);
  } catch (error) {
    if (error instanceof PreviewExpiredError) throw error;
    return getPage('/', request);
  }
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<PageRequest & { e?: string; next?: string }>;
}) {
  const { e, next, preview, platform: subdomain } = await searchParams;
  const request: PageRequest = { preview, platform: subdomain };
  const bridge = Boolean(preview) && env.dashboardOrigins.length > 0;

  if (!preview) {
    if (await readStudent()) redirect(next && isInternalPath(next) ? next : '/account');

    if (await readPending()) redirect(ACCOUNT_VERIFY_SLUG);
  }

  Object.assign(authRequest(), { step: 'email' as const, error: e });

  let rendered: Awaited<ReturnType<typeof getPage>>;
  try {
    rendered = await loadAccountPage(request);
  } catch (error) {
    if (error instanceof PreviewExpiredError) return <PreviewExpired />;
    throw error;
  }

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
        <Layout platform={platform} {...groupSlots({ rendered, layout, platform, preview: bridge })}>
          {authored.length > 0 ? (
            <SectionRenderer
              sections={authored}
              theme={layout}
              platform={platform}
              preview={bridge}
            />
          ) : (
            <div className="sc-account">
              <div className="sc-account__card">
                <AuthPanel />
              </div>
            </div>
          )}
        </Layout>
        {bridge ? <PreviewBridge dashboardOrigins={env.dashboardOrigins} /> : <Tracker locale={platform.locale} />}
      </body>
    </html>
  );
}
