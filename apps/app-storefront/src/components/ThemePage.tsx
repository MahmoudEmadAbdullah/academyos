import { ColorModeScript } from '@/components/ColorMode';
import { groupSlots } from '@/components/GroupSlots';
import { PoweredBy } from '@/components/PoweredBy';
import { PreviewBridge } from '@/components/PreviewBridge';
import { PreviewRibbon } from '@/components/PreviewRibbon';
import { SectionRenderer } from '@/components/SectionRenderer';
import { Tracker } from '@/components/Tracker';
import { tokensToCssVars } from '@/lib/design-tokens';
import { env } from '@/lib/env';
import { fontVariables } from '@/lib/fonts';
import { I18nProvider } from '@/lib/i18n/client';
import { loadLayout } from '@/themes/registry';
import type { RenderedPage, StudentSummary } from '@/types/platform';
import type { PageContext } from '@/types/theme';

export async function ThemePage({
  rendered,
  student,
  preview,
  context,
  extra,
}: {
  rendered: RenderedPage;
  student: StudentSummary | null;
  preview: boolean;
  context: PageContext;
  extra?: React.ReactNode;
}) {
  const { platform, theme, page } = rendered;
  const bridge = preview && env.dashboardOrigins.length > 0;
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
          <Layout platform={platform} page={page} student={student} {...groupSlots({ rendered, layout, platform, student, preview: bridge })}>
            <SectionRenderer sections={page.sections} theme={layout} platform={platform} student={student} preview={bridge} context={context} />
          </Layout>
          {extra}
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
