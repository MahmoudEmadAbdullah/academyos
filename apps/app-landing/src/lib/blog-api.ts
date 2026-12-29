import { cache } from "react";

import { API_URL, REVALIDATE_SECONDS } from "./site-api";
import { BLOG_PAGE_SIZE } from "@academyos/constants";

export { BLOG_PAGE_SIZE };

export type BlogRef = { id: string; name: string; slug: string };
export type BlogAuthor = { id: string; name: string; slug: string; title: string; bio: string; avatar: string | null; links: { label: string; href: string }[] };

export type BlogPostSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  category: BlogRef | null;
  author: BlogAuthor | null;
  tags: { slug: string; label: string }[];
  publishedAt: string;
  updatedAt: string;
  readingMinutes: number;
  featured: boolean;
};

export type BlogBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; level: 2 | 3; text: string }
  | { id: string; type: "list"; ordered?: boolean; items: string[] }
  | { id: string; type: "quote"; text: string; cite?: string }
  | { id: string; type: "callout"; tone: "info" | "tip" | "warning"; text: string }
  | { id: string; type: "image"; url: string | null; alt?: string; caption?: string }
  | { id: string; type: "video"; provider: "youtube" | "vimeo"; videoId: string; caption?: string }
  | { id: string; type: "code"; language?: string; text: string }
  | { id: string; type: "cta"; title: string; text?: string; label: string; href: string }
  | { id: string; type: "faq"; faq: { q: string; a: string }[] }
  | { id: string; type: "divider" };

export type BlogPost = BlogPostSummary & {
  body: BlogBlock[];
  seo: { title: string | null; description: string | null; image: string | null; noindex: boolean };
};

export type BlogCategory = { id: string; name: string; slug: string; description: string; seoTitle: string | null; seoDescription: string | null; postsCount: number | null };

export type BlogList = {
  posts: BlogPostSummary[];
  total: number;
  page: number;
  pages: number;
  notFound: boolean;
  category: BlogCategory | null;
  tag: { slug: string; label: string } | null;
  author: BlogAuthor | null;
  categories: BlogCategory[];
};

const AUTHOR = `id name slug title bio avatar links { label href }`;
const SUMMARY = `id slug title excerpt cover featured readingMinutes publishedAt updatedAt category { id name slug } author { ${AUTHOR} } tags { slug label }`;
const CATEGORY = `id name slug description seoTitle seoDescription postsCount`;

const LIST = `
  query SiteBlogPosts($locale: String!, $category: String, $tag: String, $author: String, $search: String, $page: Int, $limit: Int) {
    siteBlogPosts(locale: $locale, category: $category, tag: $tag, author: $author, search: $search, page: $page, limit: $limit) {
      posts { ${SUMMARY} } total page pages notFound
      category { ${CATEGORY} } tag { slug label } author { ${AUTHOR} } categories { ${CATEGORY} }
    }
  }
`;
const POST = `
  query SiteBlogPost($locale: String!, $slug: String!) {
    siteBlogPost(locale: $locale, slug: $slug) {
      redirect
      translation { slug locale }
      post { ${SUMMARY} body seo { title description image noindex } }
      related { ${SUMMARY} }
    }
  }
`;
const FEED = `query SiteBlogFeed($locale: String!) { siteBlogFeed(locale: $locale) { posts { slug publishedAt updatedAt } } }`;

export const BLOG_CACHE_TAG = "site:blog";

async function request<T>(query: string, variables: Record<string, unknown>, revalidate = REVALIDATE_SECONDS): Promise<T | null> {
  if (!API_URL) return null;
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }),
      next: { revalidate, tags: [BLOG_CACHE_TAG] },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: T };
    return body.data ?? null;
  } catch {
    return null;
  }
}

export const getBlogList = cache(async (locale: string, category: string, tag: string, author: string, search: string, page: number): Promise<BlogList | null> => {
  const data = await request<{ siteBlogPosts: BlogList }>(
    LIST,
    { locale, category: category || null, tag: tag || null, author: author || null, search: search || null, page, limit: BLOG_PAGE_SIZE },
    search ? 0 : REVALIDATE_SECONDS,
  );
  return data?.siteBlogPosts ?? null;
});

export type BlogPostResult = { post: BlogPost; related: BlogPostSummary[]; translation: { slug: string; locale: string } | null } | { redirect: string } | null;

export const getBlogPost = cache(async (locale: string, slug: string): Promise<BlogPostResult | "unavailable"> => {
  const data = await request<{ siteBlogPost: { post: BlogPost | null; related: BlogPostSummary[]; redirect: string | null; translation: { slug: string; locale: string } | null } }>(POST, {
    locale,
    slug,
  });
  if (!data) return "unavailable";
  const result = data.siteBlogPost;
  if (result.redirect) return { redirect: result.redirect };
  return result.post ? { post: result.post, related: result.related, translation: result.translation } : null;
});

export const getBlogFeed = cache(async (locale: string): Promise<{ slug: string; publishedAt: string; updatedAt: string }[]> => {
  const data = await request<{ siteBlogFeed: { posts: { slug: string; publishedAt: string; updatedAt: string }[] } }>(FEED, { locale }, 600);
  return data?.siteBlogFeed.posts ?? [];
});

export type InlinePart = { kind: "text" | "bold" | "italic"; text: string } | { kind: "link"; text: string; href: string };

const TOKEN = /\[([^\]\n]{1,300})\]\(([^)\s]{1,600})\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ kind: "text", text: text.slice(last, index) });
    if (match[1] !== undefined) {
      const href = /^https?:\/\//i.test(match[2]) || (match[2].startsWith("/") && !match[2].startsWith("//")) ? match[2] : null;
      parts.push(href ? { kind: "link", text: match[1], href } : { kind: "text", text: match[1] });
    } else if (match[3] !== undefined) parts.push({ kind: "bold", text: match[3] });
    else if (match[4] !== undefined) parts.push({ kind: "italic", text: match[4] });
    last = index + match[0].length;
  }
  if (last < text.length) parts.push({ kind: "text", text: text.slice(last) });
  return parts;
}

export const plainInline = (text: string): string => parseInline(text).map((part) => part.text).join("");
export const headingAnchor = (id: string): string => `h-${id.slice(-8).toLowerCase()}`;

export const blogHref = (locale: string, slug?: string) => (slug ? `/${locale}/blog/${encodeURIComponent(slug)}` : `/${locale}/blog`);
export const blogCategoryHref = (locale: string, slug: string) => `/${locale}/blog/category/${encodeURIComponent(slug)}`;
export const blogTagHref = (locale: string, slug: string) => `/${locale}/blog/tag/${encodeURIComponent(slug)}`;
export const blogAuthorHref = (locale: string, slug: string) => `/${locale}/blog/author/${encodeURIComponent(slug)}`;
