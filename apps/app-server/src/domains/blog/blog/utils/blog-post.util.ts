import { randomBytes } from 'node:crypto';
import { BLOG_LIMITS } from '@academyos/constants';
import { BlogPostState } from '@academyos/enums';

export function postState(publishedAt: Date | null | undefined, now: Date = new Date()): BlogPostState {
  if (!publishedAt) return BlogPostState.DRAFT;
  return publishedAt.getTime() > now.getTime() ? BlogPostState.SCHEDULED : BlogPostState.PUBLISHED;
}

export interface VisibleCandidate {
  publishedAt?: Date | null;
  deleted?: boolean;
}

export function isPublished(post: VisibleCandidate, now: Date = new Date()): boolean {
  return !post.deleted && postState(post.publishedAt, now) === BlogPostState.PUBLISHED;
}

export function publishedFilter(space: string, now: Date = new Date()) {
  return { space, deleted: false, publishedAt: { $ne: null, $lte: now } };
}

export function stateFilter(state: BlogPostState, now: Date = new Date()) {
  switch (state) {
    case BlogPostState.DRAFT:
      return { publishedAt: null };
    case BlogPostState.SCHEDULED:
      return { publishedAt: { $gt: now } };
    case BlogPostState.PUBLISHED:
      return { publishedAt: { $ne: null, $lte: now } };
  }
}

const SLUG_PATTERN = /^[\p{Ll}\p{Lo}\p{N}]+(?:-[\p{Ll}\p{Lo}\p{N}]+)*$/u;

export function normalizeSlug(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const slug = value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, BLOG_LIMITS.slug)
    .replace(/-+$/g, '');
  return slug && SLUG_PATTERN.test(slug) ? slug : null;
}

export function slugFromTitle(title: string): string {
  return normalizeSlug(title) ?? randomSlug();
}

export const randomSlug = (): string => `post-${randomBytes(3).toString('hex')}`;

export function slugCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  return `${base.slice(0, BLOG_LIMITS.slug - suffix.length).replace(/-+$/g, '')}${suffix}`;
}

export interface BlogTag {
  slug: string;
  label: string;
}

export function normalizeTags(input: unknown): BlogTag[] {
  if (!Array.isArray(input)) return [];
  const out: BlogTag[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    const label = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().replace(/^#+/, '').slice(0, BLOG_LIMITS.tagLabel).trim() : '';
    const slug = normalizeSlug(label);
    if (!label || !slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push({ slug, label });
    if (out.length >= BLOG_LIMITS.tags) break;
  }
  return out;
}

export interface RelatedCandidate {
  id: string;
  category: string;
  tags: string[];
  publishedAt: Date;
}

export function pickRelated(current: { id: string; category: string; tags: string[] }, candidates: RelatedCandidate[], max: number): string[] {
  const tags = new Set(current.tags);
  return candidates
    .filter((item) => item.id !== current.id)
    .map((item) => ({
      id: item.id,
      score: item.tags.filter((tag) => tags.has(tag)).length * 2 + (item.category === current.category ? 1 : 0),
      time: item.publishedAt.getTime(),
    }))
    .sort((a, b) => b.score - a.score || b.time - a.time)
    .slice(0, max)
    .map((item) => item.id);
}
