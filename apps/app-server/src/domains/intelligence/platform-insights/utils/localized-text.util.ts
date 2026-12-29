export interface LocalizedText {
  ar: string;
  en: string;
}

export const toLocalized = (value: unknown): LocalizedText | null => {
  if (typeof value === 'string') return value ? { ar: value, en: value } : null;
  if (!value || typeof value !== 'object') return null;

  const { ar, en } = value as { ar?: unknown; en?: unknown };
  const arabic = typeof ar === 'string' && ar ? ar : null;
  const english = typeof en === 'string' && en ? en : null;
  if (!arabic && !english) return null;

  return { ar: arabic ?? english!, en: english ?? arabic! };
};
