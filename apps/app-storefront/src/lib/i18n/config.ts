export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar';

export const LOCALE_COOKIE = 'academyos_locale';

export const LOCALE_HEADER = 'x-academyos-locale';

export const PATH_HEADER = 'x-academyos-path';

export const SEARCH_HEADER = 'x-academyos-search';

export const isLocale = (value: unknown): value is Locale =>
  typeof value === 'string' && (LOCALES as readonly string[]).includes(value);

export function splitLocalePrefix(pathname: string): { locale: Locale | null; path: string } {
  const match = pathname.match(/^\/(ar|en)(?=\/|$)/);
  if (!match) return { locale: null, path: pathname };
  return { locale: match[1] as Locale, path: pathname.slice(match[0].length) || '/' };
}

export function localizedPath(path: string, locale: string, defaultLocale: string): string {
  if (locale === defaultLocale) return path;
  return `/${locale}${path === '/' ? '' : path}`;
}

export const intlTag = (locale: string): string => (locale === 'en' ? 'en-GB' : 'ar-EG');

export const directionOf = (locale: string): 'rtl' | 'ltr' => (locale === 'en' ? 'ltr' : 'rtl');
