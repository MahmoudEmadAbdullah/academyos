import { PREVIEW_EXIT } from '@/lib/routes';
import { getMessages } from '@/lib/i18n';

export function PreviewRibbon({ locale, ended }: { locale?: string; ended?: boolean }) {
  const m = getMessages(locale);
  return (
    <div className="sc-preview-ribbon" role="status" data-ended={ended || undefined}>
      <span>{ended ? m.system.previewEnded : m.system.previewMode}</span>
      <a href={`?preview=${PREVIEW_EXIT}`}>{ended ? m.system.previewDismiss : m.system.previewExit}</a>
    </div>
  );
}
