export type CatalogScale = 'shelves' | 'shelf' | 'cards' | 'empty';

export const FULL_CATALOG_MIN = 7;

export function catalogScale(size: number | null | undefined): CatalogScale {
  if (size === null || size === undefined || size >= FULL_CATALOG_MIN) return 'shelves';
  if (size >= 4) return 'shelf';
  return size >= 1 ? 'cards' : 'empty';
}
