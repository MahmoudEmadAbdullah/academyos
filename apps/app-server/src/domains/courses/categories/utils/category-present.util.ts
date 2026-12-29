import { categoryPath } from 'src/shared/constants';

export interface StoreCategory {
  id: string;
  parent: string | null;
  slug: string;
  href: string;
  name: string;
  shortName: string;
  description: string | null;
  icon: string | null;
  cover: string | null;
  position: number;
}

interface CategoryLike {
  _id: unknown;
  parent?: unknown;
  slug: string;
  name: string;
  shortName?: string | null;
  description?: string | null;
  icon?: string | null;
  cover?: string | null;
  position?: number | null;
}

export function toStoreCategory(row: CategoryLike): StoreCategory {
  return {
    id: String(row._id),
    parent: row.parent ? String(row.parent) : null,
    slug: row.slug,
    href: categoryPath(row.slug),
    name: row.name,
    shortName: row.shortName?.trim() || row.name,
    description: row.description ?? null,
    icon: row.icon ?? null,
    cover: row.cover ?? null,
    position: row.position ?? 0,
  };
}
