import { COURSES_SLUG } from './routes';
import type { Block } from '@/types/platform';
import type { CourseCatalogPreset, EnumKey } from '@academyos/enums';

export type CatalogPreset = EnumKey<typeof CourseCatalogPreset>;

export interface StoreCategory {
  slug: string;
  href: string;
  parent: string | null;
  name: string;
  shortName: string;
  description: string | null;
  icon: string | null;
  cover: string | null;
  courses: number;
}

export interface StoreCategoryTree {
  preset: CatalogPreset;
  levelOne: { ar: string; en: string };
  levelTwo: { ar: string; en: string };
  categories: StoreCategory[];
}

export interface CourseCategoryRef {
  name: string;
  shortName: string;
  slug: string;
  href: string;
  parent: { name: string; shortName: string; slug: string; href: string } | null;
}

export interface Crumb {
  label: string;
  href: string;
}

export function courseCrumbs(categories: readonly CourseCategoryRef[] | null | undefined): Crumb[] {
  const main = categories?.[0];
  if (!main) return [];
  return [...(main.parent ? [{ label: main.parent.name, href: main.parent.href }] : []), { label: main.name, href: main.href }];
}

export interface CategoryChip {
  label: string;
  href: string;
  count: string | null;
  active: boolean;
}

export interface CategoryNav {
  current: StoreCategory | null;
  parent: StoreCategory | null;
  roots: CategoryChip[];
  children: CategoryChip[];
  label: string;
}

export function categoryNav(
  categories: readonly StoreCategory[],
  currentSlug: string | null,
  text: { all: string; allIn: (name: string) => string; filter: string; count: (n: number) => string },
): CategoryNav | null {
  const current = currentSlug ? (categories.find((item) => item.slug === currentSlug) ?? null) : null;
  const parent = current?.parent ? (categories.find((item) => item.slug === current.parent) ?? null) : null;
  const root = parent ?? current;
  const shown = (item: StoreCategory) => item.courses > 0 || item.slug === current?.slug || item.slug === root?.slug;

  const roots = categories.filter((item) => !item.parent && shown(item));
  if (!roots.length) return null;

  const children = root ? categories.filter((item) => item.parent === root.slug && shown(item)) : [];
  const chip = (item: StoreCategory, active: boolean): CategoryChip => ({ label: item.shortName || item.name, href: item.href, count: text.count(item.courses), active });

  return {
    current,
    parent,
    label: text.filter,
    roots: [{ label: text.all, href: COURSES_SLUG, count: null, active: !root }, ...roots.map((item) => chip(item, item.slug === root?.slug))],
    children: children.length
      ? [
          { label: text.allIn(root!.shortName || root!.name), href: root!.href, count: null, active: current?.slug === root!.slug },
          ...children.map((item) => chip(item, item.slug === current?.slug)),
        ]
      : [],
  };
}

export interface CategoryCard {
  id: string;
  slug: string;
  href: string;
  name: string;
  shortName: string;
  description: string | null;
  icon: string | null;
  cover: string | null;
  courses: number;
}

export interface CategoryGroup extends CategoryCard {
  children: CategoryCard[];
}

export const liveCategories = (resolved: Record<string, unknown> | null | undefined, key = 'categories'): CategoryGroup[] => {
  const value = resolved?.[key];
  return Array.isArray(value) ? (value as CategoryGroup[]).filter((item) => item && typeof item.href === 'string') : [];
};

export interface GradeRow {
  id: string;
  stageId: string;
  stage: string;
  order: number;
  label: string;
  short: string;
  courses: number;
  href: string;
}

export function gradeRows(groups: readonly CategoryGroup[]): GradeRow[] {
  return groups.flatMap((group) => {
    const stage = group.shortName || group.name;
    const items = group.children.length ? group.children : [group];
    return items.map((item, index) => ({
      id: item.id,
      stageId: group.id,
      stage,
      order: index + 1,
      label: item.name,
      short: item.shortName || item.name,
      courses: item.courses,
      href: item.href,
    }));
  });
}

export interface CategoryLink {
  id: string;
  label: string;
  href: string;
  icon?: string;
  block?: string;
}

export function categoryLinks(
  resolved: Record<string, unknown> | null | undefined,
  blocks: readonly Block[],
  options: { source?: unknown; type?: string; labelKey?: string } = {},
): CategoryLink[] {
  const live = options.source === 'manual' ? [] : liveCategories(resolved);
  if (live.length) {
    return live.map((group) => ({ id: group.id, label: group.shortName || group.name, href: group.href, icon: group.icon ?? undefined }));
  }
  const labelKey = options.labelKey ?? 'label';
  return blocks
    .filter((block) => (!options.type || block.type === options.type) && typeof block.settings[labelKey] === 'string' && block.settings[labelKey])
    .map((block) => ({
      id: block.id,
      label: String(block.settings[labelKey]),
      href: typeof block.settings.href === 'string' && block.settings.href ? block.settings.href : COURSES_SLUG,
      icon: typeof block.settings.icon === 'string' ? block.settings.icon : undefined,
      block: block.id,
    }));
}
