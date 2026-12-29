import 'server-only';
import { cookies, headers } from 'next/headers';
import { LOCALE_COOKIE, LOCALE_HEADER, PATH_HEADER, SEARCH_HEADER, isLocale, type Locale } from './config';

export async function requestedLocale(): Promise<Locale | null> {
  const value = (await headers()).get(LOCALE_HEADER);
  if (isLocale(value)) return value;
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : null;
}

export async function requestedLocaleSafe(): Promise<Locale | null> {
  try {
    return await requestedLocale();
  } catch {
    return null;
  }
}

export async function requestPath(): Promise<string> {
  return (await headers()).get(PATH_HEADER) ?? '/';
}

export async function requestSearch(): Promise<string> {
  return (await headers()).get(SEARCH_HEADER) ?? '';
}
