export type LocalizedText = { ar: string; en: string };

export const pickText = (value: unknown, locale: string): string | undefined => {
  if (typeof value === "string") return value || undefined;
  if (!value || typeof value !== "object") return undefined;

  const { ar, en } = value as Partial<LocalizedText>;
  const wanted = locale.startsWith("ar") ? ar : en;
  return wanted || ar || en || undefined;
};
