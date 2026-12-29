import { cache } from 'react';
import { gql } from './api';
import { resolveHost } from './host';
import { getI18n } from './i18n/current';
import { platformCacheTag } from './page-data';
import { STORE_BLOG_FEED, STORE_BLOG_POST, STORE_BLOG_POSTS } from './queries';
import type { BlogAuthor, BlogCategory, BlogPost, BlogPostSummary, BlogTag } from './blog-types';

export * from './blog-types';

export interface BlogList {
  posts: BlogPostSummary[];
  total: number;
  page: number;
  pages: number;
  notFound: boolean;
  category: BlogCategory | null;
  tag: BlogTag | null;
  author: BlogAuthor | null;
  categories: BlogCategory[];
}

export interface BlogListFilter {
  category?: string;
  tag?: string;
  author?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export const getBlogList = cache(async (category: string, tag: string, author: string, search: string, page: number, limit: number): Promise<BlogList | null> => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  if (!host) return null;
  try {
    const data = await gql<{ storeBlogPosts: BlogList }>(STORE_BLOG_POSTS, {
      variables: { host, category: category || null, tag: tag || null, author: author || null, search: search || null, page, limit, locale },
      revalidate: search ? 0 : 300,
      tags: [platformCacheTag(host)],
    });
    return data.storeBlogPosts;
  } catch {
    return null;
  }
});

export type BlogPostResult = { post: BlogPost; related: BlogPostSummary[] } | { redirect: string } | null;

export const getBlogPost = cache(async (slug: string): Promise<BlogPostResult> => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  if (!host) return null;
  try {
    const data = await gql<{ storeBlogPost: { post: BlogPost | null; related: BlogPostSummary[]; redirect: string | null } }>(STORE_BLOG_POST, {
      variables: { host, slug, locale },
      revalidate: 300,
      tags: [platformCacheTag(host)],
    });
    const result = data.storeBlogPost;
    if (result.redirect) return { redirect: result.redirect };
    return result.post ? { post: result.post, related: result.related } : null;
  } catch {
    return null;
  }
});

export const getBlogFeed = cache(async (): Promise<BlogPostSummary[]> => {
  const [host, { content: locale }] = await Promise.all([resolveHost(), getI18n()]);
  if (!host) return [];
  try {
    const data = await gql<{ storeBlogFeed: { posts: BlogPostSummary[] } }>(STORE_BLOG_FEED, {
      variables: { host, locale },
      revalidate: 600,
      tags: [platformCacheTag(host)],
    });
    return data.storeBlogFeed.posts;
  } catch {
    return [];
  }
});
