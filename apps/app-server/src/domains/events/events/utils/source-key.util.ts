export const encodeSourceKey = (source: string): string => source.replace(/\./g, ',');

export const decodeSourceKey = (key: string): string => key.replace(/,/g, '.');

export const cleanSource = (raw: string | null | undefined): string | null => {
  const value = (raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/[^a-z0-9.-]/g, '')
    .slice(0, 60);
  return value || null;
};

export const cleanDimension = (raw: string | null | undefined): string | null => {
  const value = (raw ?? '')
    .replace(/[\u0000-\u001f$<>"'`\\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
  return value || null;
};
