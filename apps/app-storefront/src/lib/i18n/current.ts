import 'server-only';
import { cache } from 'react';
import { getPage } from '../page-data';
import { formatFor, type Format } from './format';
import { getMessages, type Messages } from './messages';

export interface I18n {
  locale: string;
  defaultLocale: string;
  locales: string[];
  m: Messages;
  f: Format;
  content: string | null;
}

export const getI18n = cache(async (): Promise<I18n> => {
  let platform: { locale?: string; defaultLocale?: string; locales?: string[] } = {};
  try {
    platform = (await getPage('/')).platform;
  } catch {
  }
  const locale = platform.locale ?? 'ar';
  const defaultLocale = platform.defaultLocale ?? locale;
  return {
    locale,
    defaultLocale,
    locales: platform.locales ?? [defaultLocale],
    m: getMessages(locale),
    f: formatFor(locale),
    content: locale === defaultLocale ? null : locale,
  };
});
