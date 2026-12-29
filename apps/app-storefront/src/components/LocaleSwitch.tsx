import { getMessages } from '@/lib/i18n';
import { requestPath, requestSearch } from '@/lib/i18n/request-locale';
import type { PlatformSummary } from '@/types/platform';

export async function LocaleSwitch({ platform, className }: { platform: PlatformSummary; className?: string }) {
  const locales = platform.locales ?? [];
  if (locales.length < 2) return null;

  const target = locales.find((code) => code !== platform.locale) ?? locales[0];
  const [path, search] = await Promise.all([requestPath(), requestSearch()]);
  const m = getMessages(platform.locale);
  const label = getMessages(target).common.language[target as 'ar' | 'en'];

  return (
    <a
      className={className ?? 'sc-locale'}
      href={`/${target}${path === '/' ? '' : path}${search}`}
      hrefLang={target}
      lang={target}
      aria-label={`${m.common.language.label}: ${label}`}
    >
      {label}
    </a>
  );
}
