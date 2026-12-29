import { UtmInfo } from '../types/utm-info.type';

export const UTM_MAX_LENGTH = 120;

const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_adset'] as const;

export function normalizeUtm(input: unknown): UtmInfo | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;

  const clean = (key: (typeof KEYS)[number]): string | null => {
    const value = raw[key];
    if (typeof value !== 'string') return null;
    const text = value
      .normalize('NFKC')
      .replace(/[^\p{L}\p{N} _.\-+|:/]/gu, '')
      .trim()
      .slice(0, UTM_MAX_LENGTH);
    if (!text) return null;
    return key === 'utm_source' || key === 'utm_medium' ? text.toLowerCase() : text;
  };

  const utm = Object.fromEntries(KEYS.map((key) => [key, clean(key)])) as unknown as UtmInfo;
  return KEYS.some((key) => utm[key]) ? utm : null;
}
