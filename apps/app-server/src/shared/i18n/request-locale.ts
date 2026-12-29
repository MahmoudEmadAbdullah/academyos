import { AsyncLocalStorage } from 'node:async_hooks';
import { SupportedLocale, isSupportedLocale } from '../constants/translations-constants';

export const LOCALE_HEADER = 'x-locale';

const storage = new AsyncLocalStorage<{ locale: SupportedLocale | null }>();

export function withRequestLocale<T>(raw: unknown, run: () => T): T {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const locale = typeof value === 'string' && isSupportedLocale(value.trim().toLowerCase()) ? (value.trim().toLowerCase() as SupportedLocale) : null;
  return storage.run({ locale }, run);
}

export const requestLocale = (): SupportedLocale | null => storage.getStore()?.locale ?? null;
