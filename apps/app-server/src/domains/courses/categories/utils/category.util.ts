import { CATEGORY_ICONS, CATEGORY_LEVEL_LABELS, CategoryLevelLabels, CategoryPresetStage, CategoryText, SCHOOL_STAGES } from 'src/shared/constants';
import { CATEGORY_LIMITS } from '@academyos/constants';
import { CourseCatalogPreset } from '@academyos/enums';

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export const cleanCategoryLine = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

export function normalizeCategorySlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const slug = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, CATEGORY_LIMITS.slug)
    .replace(/-+$/g, '');
  return slug && SLUG_PATTERN.test(slug) ? slug : null;
}

export function categorySlugCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  return `${base.slice(0, CATEGORY_LIMITS.slug - suffix.length).replace(/-+$/g, '')}${suffix}`;
}

export function normalizeCategoryIcon(raw: unknown): string | null {
  return typeof raw === 'string' && (CATEGORY_ICONS as readonly string[]).includes(raw) ? raw : null;
}

export function normalizeCategoryCover(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return /^(media|asset):\/\/[\w.\-:/]+$/.test(value) ? value : null;
}

export const uniqueCategoryIds = (ids: readonly unknown[]): string[] =>
  [...new Set(ids.map((id) => String(id ?? '').trim()).filter(Boolean))];

export interface CategoryRowLike {
  _id: unknown;
  parent?: unknown;
  position?: number | null;
  hidden?: boolean | null;
  createdAt?: Date | string | null;
}

export interface CategoryNode<T extends CategoryRowLike> {
  row: T;
  children: T[];
}

const idOf = (value: unknown): string | null => (value == null ? null : String(value));

const byPosition = (a: CategoryRowLike, b: CategoryRowLike): number =>
  (a.position ?? 0) - (b.position ?? 0) ||
  new Date(a.createdAt ?? 0).getTime() - new Date(b.createdAt ?? 0).getTime();

export function buildCategoryTree<T extends CategoryRowLike>(rows: readonly T[]): CategoryNode<T>[] {
  const roots = rows.filter((row) => !idOf(row.parent)).sort(byPosition);
  const rootIds = new Set(roots.map((row) => String(row._id)));
  const children = new Map<string, T[]>();
  for (const row of rows) {
    const parent = idOf(row.parent);
    if (!parent || !rootIds.has(parent)) continue;
    children.set(parent, [...(children.get(parent) ?? []), row]);
  }
  return roots.map((row) => ({ row, children: (children.get(String(row._id)) ?? []).sort(byPosition) }));
}

export function visibleCategoryIds(rows: readonly CategoryRowLike[]): Set<string> {
  const visible = new Set<string>();
  for (const node of buildCategoryTree(rows)) {
    if (node.row.hidden) continue;
    visible.add(String(node.row._id));
    for (const child of node.children) if (!child.hidden) visible.add(String(child._id));
  }
  return visible;
}

export function categoryScope(rows: readonly CategoryRowLike[], id: string, only?: Set<string>): string[] {
  const allowed = (value: string) => !only || only.has(value);
  const row = rows.find((item) => String(item._id) === id);
  if (!allowed(id) || !row) return [];
  const parent = idOf(row.parent);
  if (parent) return allowed(parent) ? [id, parent] : [id];
  const children = rows.filter((item) => idOf(item.parent) === id).map((item) => String(item._id)).filter(allowed);
  return [id, ...children];
}

export function countCategoryCourses(
  rows: readonly CategoryRowLike[],
  courses: readonly { _id?: unknown; categories?: readonly unknown[] | null }[],
): Map<string, number> {
  const parentOf = new Map(rows.map((row) => [String(row._id), idOf(row.parent)]));
  const childrenOf = new Map<string, string[]>();
  for (const [id, parent] of parentOf) if (parent) childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), id]);
  const sets = new Map<string, Set<string>>();
  const add = (category: string, course: string) => {
    if (!sets.has(category)) sets.set(category, new Set());
    sets.get(category)!.add(course);
  };
  courses.forEach((course, index) => {
    const key = course._id != null ? String(course._id) : `#${index}`;
    for (const raw of course.categories ?? []) {
      const id = String(raw);
      if (!parentOf.has(id)) continue;
      add(id, key);
      const parent = parentOf.get(id);
      if (parent) add(parent, key);
      else for (const child of childrenOf.get(id) ?? []) add(child, key);
    }
  });
  return new Map(rows.map((row) => [String(row._id), sets.get(String(row._id))?.size ?? 0]));
}

export type CategoryPlacementError =
  | 'PARENT_NOT_FOUND'
  | 'PARENT_IS_CHILD'
  | 'PARENT_IS_SELF'
  | 'HAS_CHILDREN';

export function categoryPlacementError(input: {
  id: string | null;
  parentId: string | null;
  parent: CategoryRowLike | null;
  hasChildren: boolean;
}): CategoryPlacementError | null {
  if (!input.parentId) return null;
  if (input.id && input.parentId === input.id) return 'PARENT_IS_SELF';
  if (!input.parent) return 'PARENT_NOT_FOUND';
  if (idOf(input.parent.parent)) return 'PARENT_IS_CHILD';
  if (input.hasChildren) return 'HAS_CHILDREN';
  return null;
}

export function resolveLevelLabels(
  preset: CourseCatalogPreset | null | undefined,
  saved: { levelOne?: Partial<CategoryText> | null; levelTwo?: Partial<CategoryText> | null } | null | undefined,
): CategoryLevelLabels {
  const base = CATEGORY_LEVEL_LABELS[preset ?? CourseCatalogPreset.NONE] ?? CATEGORY_LEVEL_LABELS[CourseCatalogPreset.NONE];
  const pick = (value: string | undefined, fallback: string) => cleanCategoryLine(value, CATEGORY_LIMITS.label) || fallback;
  return {
    one: { ar: pick(saved?.levelOne?.ar, base.one.ar), en: pick(saved?.levelOne?.en, base.one.en) },
    two: { ar: pick(saved?.levelTwo?.ar, base.two.ar), en: pick(saved?.levelTwo?.en, base.two.en) },
  };
}

export const pickCategoryText = (text: CategoryText, locale: string | null | undefined): string =>
  locale === 'en' ? text.en || text.ar : text.ar || text.en;

export interface PresetStageRequest {
  key: string;
  grades?: readonly number[] | null;
}

export interface PresetCategoryPlan {
  slug: string;
  name: string;
  shortName: string | null;
  icon: string | null;
  children: { slug: string; name: string; shortName: string | null }[];
}

export function presetCategories(
  request: readonly PresetStageRequest[],
  locale: string | null | undefined,
  stages: readonly CategoryPresetStage[] = SCHOOL_STAGES,
): PresetCategoryPlan[] {
  const wanted = new Map(request.map((item) => [item.key, item.grades ?? null]));
  return stages
    .filter((stage) => wanted.has(stage.key))
    .map((stage) => {
      const picked = wanted.get(stage.key);
      const grades = picked?.length ? stage.grades.filter((_, index) => picked.includes(index + 1)) : stage.grades;
      return {
        slug: stage.slug,
        name: pickCategoryText(stage.name, locale),
        shortName: null,
        icon: stage.icon,
        children: grades.map((grade) => ({
          slug: grade.slug,
          name: pickCategoryText(grade.name, locale),
          shortName: pickCategoryText(grade.short, locale),
        })),
      };
    })
    .filter((stage) => stage.children.length > 0);
}
