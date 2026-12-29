import { ColorModeScript } from '@/components/ColorMode';
import { I18nProvider } from '@/lib/i18n/client';
import type { Metadata } from 'next';
import { SectionRenderer } from '@/components/SectionRenderer';
import { groupSlots } from '@/components/GroupSlots';
import { tokensToCssVars } from '@/lib/design-tokens';
import { fontVariables } from '@/lib/fonts';
import { getPage, segmentsToPath, PreviewExpiredError, type PageRequest } from '@/lib/page-data';
import { PreviewExpired } from '@/components/PreviewExpired';
import { PreviewBridge } from '@/components/PreviewBridge';
import { PreviewRibbon } from '@/components/PreviewRibbon';
import { PoweredBy } from '@/components/PoweredBy';
import { Tracker } from '@/components/Tracker';
import { env } from '@/lib/env';
import { platformOrigin } from '@/lib/host';
import { readStudent } from '@/lib/student-session';
import { loadLayout } from '@/themes/registry';
import { getMessages } from '@/lib/i18n';
import { languageAlternates } from '@/lib/i18n/metadata';
import { requestedLocale } from '@/lib/i18n/request-locale';

interface PageProps {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<PageRequest>;
}

const toRequest = ({ preview, platform }: PageRequest): PageRequest => ({ preview, platform });

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const request = toRequest(query);

  let rendered: Awaited<ReturnType<typeof getPage>>;
  try {
    rendered = await getPage(segmentsToPath(slug), request);
  } catch (error) {
    if (error instanceof PreviewExpiredError) return { title: getMessages(await requestedLocale()).pages.preview, robots: { index: false } };
    throw error;
  }

  const { platform, page } = rendered;

  const title = page.seo?.title ?? `${page.title} | ${platform.name}`;
  const description = page.seo?.description ?? undefined;

  return {
    title,
    description,
    metadataBase: new URL(platformOrigin(platform.subdomain)),
    alternates: request.preview ? undefined : await languageAlternates(segmentsToPath(slug)),
    robots: request.preview ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      siteName: platform.name,
      images: page.seo?.image ? [page.seo.image] : undefined,
      locale: platform.locale,
      type: 'website',
    },
    icons: platform.logoUrl ? { icon: platform.logoUrl } : undefined,
  };
}

export default async function PlatformPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);

  let rendered: Awaited<ReturnType<typeof getPage>>;
  try {
    rendered = await getPage(segmentsToPath(slug), toRequest(query));
  } catch (error) {
    if (error instanceof PreviewExpiredError) return <PreviewExpired />;
    throw error;
  }

  const { platform, theme, page } = rendered;

  const student = await readStudent();
  const bridge = Boolean(query.preview) && env.dashboardOrigins.length > 0;
  const layout = await loadLayout(theme.layoutKey, theme.layoutVersion);

  const { Layout } = layout;

  return (
    <html
      lang={platform.locale}
      dir={platform.direction}
      className={fontVariables}
      style={tokensToCssVars(layout.defaultTokens, theme.designTokens)}
      suppressHydrationWarning
    >
      <body>
        <I18nProvider locale={platform.locale}>
        <ColorModeScript />
        <Layout
          platform={platform}
          page={page}
          student={student}
          {...groupSlots({ rendered, layout, platform, student, preview: bridge })}
        >
          <SectionRenderer
            sections={page.sections}
            theme={layout}
            platform={platform}
            student={student}
            preview={bridge}
          />
        </Layout>
        {platform.branded ? <PoweredBy locale={platform.locale} /> : null}
        {bridge ? (
          <PreviewBridge dashboardOrigins={env.dashboardOrigins} />
        ) : rendered.remembered || rendered.previewEnded ? (
          <PreviewRibbon locale={platform.locale} ended={rendered.previewEnded} />
        ) : (
          <Tracker locale={platform.locale} />
        )}
        </I18nProvider>
      </body>
    </html>
  );
}
