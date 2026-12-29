import { ColorModeScript } from '@/components/ColorMode';
import { I18nProvider } from '@/lib/i18n/client';
import { PreviewRibbon } from './PreviewRibbon';
import { PoweredBy } from '@/components/PoweredBy';
import { Tracker } from '@/components/Tracker';
import { tokensToCssVars } from '@/lib/design-tokens';
import { fontVariables } from '@/lib/fonts';
import { getPage } from '@/lib/page-data';
import { loadLayout } from '@/themes/registry';
import { groupSlots } from './GroupSlots';
import type { StudentSummary } from '@/types/platform';
import type { ThemeLayout } from '@/types/theme';

export async function PlatformShell({
  student,
  className,
  children,
}: {
  student?: StudentSummary | null;
  className?: string;
  children:
    | React.ReactNode
    | ((context: { layout: ThemeLayout; platform: Awaited<ReturnType<typeof getPage>>['platform'] }) => React.ReactNode);
}) {
  const rendered = await getPage('/');
  const previewing = Boolean(rendered.remembered || rendered.previewEnded);
  const { platform, theme } = rendered;
  const layout = await loadLayout(theme.layoutKey, theme.layoutVersion);

  const { Layout } = layout;
  const content = typeof children === 'function' ? children({ layout, platform }) : children;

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
        <Layout platform={platform} student={student} {...groupSlots({ rendered, layout, platform, student })}>
          {className ? <div className={className}>{content}</div> : content}
        </Layout>
        {platform.branded ? <PoweredBy locale={platform.locale} /> : null}
        {previewing ? <PreviewRibbon locale={platform.locale} ended={rendered.previewEnded} /> : <Tracker locale={platform.locale} />}
        </I18nProvider>
      </body>
    </html>
  );
}
