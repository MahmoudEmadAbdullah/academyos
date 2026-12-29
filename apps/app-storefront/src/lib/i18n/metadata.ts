import 'server-only';
import type { Metadata } from 'next';
import { getI18n } from './current';
import type { Messages } from './messages';
import { localizedPath } from './config';

export async function pageTitle(key: keyof Messages['pages'], options: { index?: boolean } = {}): Promise<Metadata> {
  const { m } = await getI18n();
  return { title: m.pages[key], ...(options.index ? {} : { robots: { index: false } }) };
}

export async function languageAlternates(path: string): Promise<Metadata['alternates']> {
  const { locale, defaultLocale, locales } = await getI18n();
  if (locales.length < 2) return undefined;
  return {
    canonical: localizedPath(path, locale, defaultLocale),
    languages: Object.fromEntries(locales.map((code) => [code, localizedPath(path, code, defaultLocale)])),
  };
}
