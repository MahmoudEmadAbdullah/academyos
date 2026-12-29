import type { BlogBlock } from './blog-body.util';
import { blogExcerpt } from './blog-body.util';
import { isPublished } from './blog-post.util';
import type { BlogTag } from './blog-post.util';

interface PopulatedCategory {
  _id: unknown;
  name: string;
  slug: string;
  hidden?: boolean;
}

interface PopulatedAuthor {
  _id: unknown;
  name: string;
  slug: string;
  title?: string;
  bio?: string;
  avatar?: string | null;
  links?: { label: string; href: string }[];
}

export interface StorePostSource {
  _id: unknown;
  slug: string;
  title: string;
  excerpt?: string;
  cover?: string | null;
  body?: BlogBlock[];
  category?: PopulatedCategory | null | unknown;
  author?: PopulatedAuthor | null | unknown;
  tags?: BlogTag[];
  seo?: { title?: string | null; description?: string | null; image?: string | null; noindex?: boolean };
  publishedAt?: Date | null;
  firstPublishedAt?: Date | null;
  contentUpdatedAt?: Date | null;
  readingMinutes?: number;
  featured?: boolean;
  locale?: string | null;
  deleted?: boolean;
}

export interface StoreCategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface StoreAuthorRef {
  id: string;
  name: string;
  slug: string;
  title: string;
  bio: string;
  avatar: string | null;
  links: { label: string; href: string }[];
}

export interface StorePostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  category: StoreCategoryRef | null;
  author: StoreAuthorRef | null;
  tags: BlogTag[];
  publishedAt: Date;
  updatedAt: Date;
  readingMinutes: number;
  featured: boolean;
}

export interface StorePost extends StorePostSummary {
  body: BlogBlock[];
  seo: { title: string | null; description: string | null; image: string | null; noindex: boolean };
}

const populated = <T extends { name: string }>(value: unknown): T | null =>
  value && typeof value === 'object' && 'name' in (value as object) ? (value as T) : null;

export function toStorePostSummary(post: StorePostSource, now: Date = new Date()): StorePostSummary | null {
  if (!isPublished(post, now)) return null;
  const category = populated<PopulatedCategory>(post.category);
  const author = populated<PopulatedAuthor>(post.author);
  const published = post.firstPublishedAt && post.firstPublishedAt <= post.publishedAt! ? post.firstPublishedAt : post.publishedAt!;
  return {
    id: String(post._id),
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt?.trim() || blogExcerpt(post.body ?? []),
    cover: post.cover ?? null,
    category: category && !category.hidden ? { id: String(category._id), name: category.name, slug: category.slug } : null,
    author: author
      ? {
          id: String(author._id),
          name: author.name,
          slug: author.slug,
          title: author.title ?? '',
          bio: author.bio ?? '',
          avatar: author.avatar ?? null,
          links: author.links ?? [],
        }
      : null,
    tags: post.tags ?? [],
    publishedAt: published,
    updatedAt: post.contentUpdatedAt ?? published,
    readingMinutes: post.readingMinutes ?? 1,
    featured: post.featured === true,
  };
}

export function toStorePost(post: StorePostSource, now: Date = new Date()): StorePost | null {
  const summary = toStorePostSummary(post, now);
  if (!summary) return null;
  return {
    ...summary,
    body: post.body ?? [],
    seo: {
      title: post.seo?.title ?? null,
      description: post.seo?.description ?? null,
      image: post.seo?.image ?? null,
      noindex: post.seo?.noindex === true,
    },
  };
}
