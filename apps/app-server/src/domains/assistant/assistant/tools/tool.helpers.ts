export const PAGE_PARAMS = {
  page: { type: 'integer', minimum: 1, description: 'رقم الصفحة — افتراضي 1' },
  limit: {
    type: 'integer',
    minimum: 1,
    maximum: 25,
    description: 'عدد النتايج — افتراضي 10، الأقصى 25',
  },
} as const;

export const pageOf = (args: {
  page?: unknown;
  limit?: unknown;
}): { page: number; limit: number } => ({
  page: Math.max(Math.floor(Number(args.page)) || 1, 1),
  limit: Math.min(Math.max(Math.floor(Number(args.limit)) || 10, 1), 25),
});

export const toMajor = (minor: number | null | undefined): number =>
  Math.round(minor ?? 0) / 100;

export const toMB = (bytes: number | null | undefined): number =>
  Math.round(((bytes ?? 0) / (1024 * 1024)) * 100) / 100;

export const text = (value: unknown): string | undefined => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || undefined;
};

export const id = (value: unknown): string => String(value);
