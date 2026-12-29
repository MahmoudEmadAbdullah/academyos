"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBlogScope } from "./blog-scope";

import { useFetch } from "@/hooks/core/use-fetch";
import type { BlogBlockType, BlogPostFilter } from "@academyos/constants";
import type { BlogPostState as BlogPostStateEnum, EnumValue } from "@academyos/enums";

export { BLOG_LIMITS, BLOG_POST_FILTERS } from "@academyos/constants";

export type { BlogPostFilter };
export type BlogPostState = EnumValue<typeof BlogPostStateEnum>;

export type { BlogBlockType };

export type BlogBlock = {
  id: string;
  type: BlogBlockType;
  text?: string;
  level?: number;
  items?: string[];
  ordered?: boolean;
  cite?: string;
  tone?: string;
  src?: string;
  url?: string | null;
  alt?: string;
  caption?: string;
  provider?: string;
  videoId?: string;
  language?: string;
  course?: string;
  label?: string;
  title?: string;
  href?: string;
  faq?: { q: string; a: string }[];
};

export type BlogRef = { id: string; name: string; slug: string };
export type BlogTag = { slug: string; label: string };

export type BlogContent = {
  title: string;
  excerpt: string;
  cover: string | null;
  coverUrl: string | null;
  body: BlogBlock[];
  categoryId: string | null;
  authorId: string | null;
  tags: BlogTag[];
  seo: { title: string | null; description: string | null; image: string | null; imageUrl: string | null; noindex: boolean };
  savedAt: string | null;
};

export type BlogPostDetail = {
  id: string;
  slug: string;
  previousSlugs: string[];
  state: BlogPostState;
  publishedAt: string | null;
  firstPublishedAt: string | null;
  contentUpdatedAt: string | null;
  featured: boolean;
  views: number;
  readingMinutes: number;
  revision: number;
  locale: string | null;
  translationOf: string | null;
  category: BlogRef | null;
  author: BlogRef | null;
  content: BlogContent;
  draft: BlogContent | null;
  updatedBy: string | null;
  updatedAt: string;
  deletedAt: string | null;
};

export type BlogPostRow = {
  id: string;
  title: string;
  slug: string;
  state: BlogPostState;
  publishedAt: string | null;
  updatedAt: string;
  featured: boolean;
  hasDraft: boolean;
  views: number;
  readingMinutes: number;
  coverUrl: string | null;
  category: BlogRef | null;
  author: BlogRef | null;
  locale: string | null;
  deletedAt: string | null;
};

export type BlogCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover: string | null;
  coverUrl: string | null;
  hidden: boolean;
  order: number;
  postsCount: number;
  locale: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type BlogAuthor = {
  id: string;
  name: string;
  slug: string;
  title: string;
  bio: string;
  avatar: string | null;
  avatarUrl: string | null;
  links: { label: string; href: string }[];
  postsCount: number;
};

export type BlogTaxonomy = { categories: BlogCategory[]; authors: BlogAuthor[]; tags: (BlogTag & { count: number })[] };

export type BlogContentInput = {
  title: string;
  excerpt: string;
  cover: string | null;
  body: Omit<BlogBlock, "url">[];
  category: string | null;
  author: string | null;
  tags: string[];
  seo: { title: string | null; description: string | null; image: string | null; noindex: boolean };
};

const CONTENT = `title excerpt cover coverUrl body categoryId authorId tags { slug label } seo { title description image imageUrl noindex } savedAt`;
const DETAIL = `
  id slug previousSlugs state publishedAt firstPublishedAt contentUpdatedAt featured views readingMinutes revision locale translationOf
  category { id name slug } author { id name slug }
  content { ${CONTENT} } draft { ${CONTENT} }
  updatedBy updatedAt deletedAt
`;
const ROW = `id title slug state publishedAt updatedAt featured hasDraft views readingMinutes coverUrl category { id name slug } author { id name slug } locale deletedAt`;
const CATEGORY = `id name slug description cover coverUrl hidden order postsCount locale seoTitle seoDescription`;
const AUTHOR = `id name slug title bio avatar avatarUrl links { label href } postsCount`;

export const BLOG_QUERIES = {
  posts: `query BlogPosts($input: BlogPostsFilterInput) { adminBlogPosts(input: $input) { total page pages counts { all published scheduled draft trash } posts { ${ROW} } } }`,
  post: `query BlogPost($id: ID!) { adminBlogPost(id: $id) { post { ${DETAIL} } } }`,
  taxonomy: `query BlogTaxonomy($locale: String) { adminBlogTaxonomy(locale: $locale) { categories { ${CATEGORY} } authors { ${AUTHOR} } tags { slug label count } } }`,
  create: `mutation CreateBlogPost($input: CreateBlogPostInput!) { createAdminBlogPost(input: $input) { post { ${DETAIL} } } }`,
  save: `mutation SaveBlogPost($id: ID!, $revision: Int!, $input: BlogPostContentInput!) { saveAdminBlogPost(id: $id, revision: $revision, input: $input) { post { ${DETAIL} } } }`,
  discard: `mutation DiscardBlogPostDraft($id: ID!, $revision: Int!) { discardAdminBlogPostDraft(id: $id, revision: $revision) { post { ${DETAIL} } } }`,
  publish: `mutation PublishBlogPost($id: ID!, $revision: Int!, $at: DateTime) { publishAdminBlogPost(id: $id, revision: $revision, at: $at) { message post { ${DETAIL} } } }`,
  unpublish: `mutation UnpublishBlogPost($id: ID!, $revision: Int!) { unpublishAdminBlogPost(id: $id, revision: $revision) { post { ${DETAIL} } } }`,
  slug: `mutation ChangeBlogPostSlug($id: ID!, $slug: String!) { changeAdminBlogPostSlug(id: $id, slug: $slug) { post { ${DETAIL} } } }`,
  featured: `mutation SetBlogPostFeatured($id: ID!, $featured: Boolean!) { setAdminBlogPostFeatured(id: $id, featured: $featured) { post { ${DETAIL} } } }`,
  remove: `mutation DeleteBlogPosts($ids: [ID!]!) { deleteAdminBlogPosts(ids: $ids) { count } }`,
  restore: `mutation RestoreBlogPost($id: ID!) { restoreAdminBlogPost(id: $id) { post { ${DETAIL} } } }`,
  saveCategory: `mutation SaveBlogCategory($input: SaveBlogCategoryInput!) { saveAdminBlogCategory(input: $input) { category { ${CATEGORY} } } }`,
  moveCategory: `mutation MoveBlogCategoryPosts($from: ID!, $to: ID) { moveAdminBlogCategoryPosts(from: $from, to: $to) { count } }`,
  deleteCategory: `mutation DeleteBlogCategory($id: ID!) { deleteAdminBlogCategory(id: $id) { success } }`,
  saveAuthor: `mutation SaveBlogAuthor($input: SaveBlogAuthorInput!) { saveAdminBlogAuthor(input: $input) { author { ${AUTHOR} } } }`,
  link: `mutation LinkBlogTranslation($id: ID!, $other: ID) { linkAdminBlogTranslation(id: $id, other: $other) { post { ${DETAIL} } } }`,
  deleteAuthor: `mutation DeleteBlogAuthor($id: ID!) { deleteAdminBlogAuthor(id: $id) { success } }`,
};

export type BlogPostsPage = {
  posts: BlogPostRow[];
  total: number;
  page: number;
  pages: number;
  counts: Record<BlogPostFilter, number>;
};

export type BlogPostsInput = { filter: BlogPostFilter; search: string; category: string; page: number; limit?: number; selected?: string[]; locale?: string };

export function useBlogPosts(input: BlogPostsInput, options: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = useBlogScope();
  return useQuery({
    queryKey: ["blog-posts", subdomain, input],
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ adminBlogPosts: BlogPostsPage }>({
        query: BLOG_QUERIES.posts,
        variables: {
          input: {
            filter: input.filter,
            search: input.search.trim() || undefined,
            category: input.category || undefined,
            page: input.page,
            limit: input.limit ?? 20,
            selected: input.selected?.length ? input.selected : undefined,
            locale: input.locale || undefined,
          },
        },
      }).then((data) => data.adminBlogPosts),
  });
}

export function useBlogPost(id: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = useBlogScope();
  return useQuery({
    queryKey: ["blog-post", subdomain, id],
    enabled: Boolean(id),
    queryFn: () => fetchQuery<{ adminBlogPost: { post: BlogPostDetail } }>({ query: BLOG_QUERIES.post, variables: { id } }).then((data) => data.adminBlogPost.post),
  });
}

export function useBlogTaxonomy(locale?: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = useBlogScope();
  return useQuery({
    queryKey: ["blog-taxonomy", subdomain, locale ?? null],
    queryFn: () => fetchQuery<{ adminBlogTaxonomy: BlogTaxonomy }>({ query: BLOG_QUERIES.taxonomy, variables: { locale: locale ?? null } }).then((data) => data.adminBlogTaxonomy),
  });
}

export const BLOG_LOCALES = ["ar", "en"] as const;

export function usePostMutation<V extends Record<string, unknown>>(key: keyof typeof BLOG_QUERIES, field: string) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = useBlogScope();
  return useMutation({
    mutationFn: (variables: V) =>
      fetchQuery<Record<string, { post: BlogPostDetail; message?: string }>>({ query: BLOG_QUERIES[key], variables }).then((data) => data[field]),
    onSuccess: (result) => {
      queryClient.setQueryData(["blog-post", subdomain, result.post.id], result.post);
      void queryClient.invalidateQueries({ queryKey: ["blog-posts", subdomain] });
    },
  });
}

export function useDeleteBlogPosts() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = useBlogScope();
  return useMutation({
    mutationFn: (ids: string[]) => fetchQuery<{ deleteAdminBlogPosts: { count: number } }>({ query: BLOG_QUERIES.remove, variables: { ids } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["blog-posts", subdomain] }),
  });
}

export function useTaxonomyMutation<V extends Record<string, unknown>>(key: keyof typeof BLOG_QUERIES) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = useBlogScope();
  return useMutation({
    mutationFn: (variables: V) => fetchQuery({ query: BLOG_QUERIES[key], variables }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["blog-taxonomy", subdomain] });
      void queryClient.invalidateQueries({ queryKey: ["blog-posts", subdomain] });
    },
  });
}

export const editableContent = (post: BlogPostDetail): BlogContent => post.draft ?? post.content;

export function toContentInput(content: BlogContent): BlogContentInput {
  return {
    title: content.title,
    excerpt: content.excerpt,
    cover: content.cover,
    body: content.body.map((block) => Object.fromEntries(Object.entries(block).filter(([key]) => key !== "url")) as Omit<BlogBlock, "url">),
    category: content.categoryId,
    author: content.authorId,
    tags: content.tags.map((tag) => tag.label),
    seo: { title: content.seo.title, description: content.seo.description, image: content.seo.image, noindex: content.seo.noindex },
  };
}

export function newBlockId(): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  let time = Date.now();
  let head = "";
  for (let index = 0; index < 10; index += 1) {
    head = alphabet[time % 32] + head;
    time = Math.floor(time / 32);
  }
  const random = crypto.getRandomValues(new Uint8Array(16));
  const tail = Array.from(random, (byte) => alphabet[byte % 32]).join("");
  return `blk_${head}${tail}`;
}
