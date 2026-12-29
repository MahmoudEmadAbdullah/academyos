"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

const LATEST = `query BuilderLatestPost { blogPosts(input: { filter: published, limit: 1 }) { posts { slug } } }`;
const POSTS = `query BuilderBlogPosts($input: BlogPostsFilterInput) { blogPosts(input: $input) { posts { id title state } } }`;
const CATEGORIES = `query BuilderBlogCategories { blogTaxonomy { categories { id name postsCount } } }`;

export function useLatestBlogSlug(enabled: boolean): string | null {
  const fetchQuery = useFetch();
  const { subdomain, can } = usePlatform();
  const query = useQuery({
    queryKey: ["builder-latest-post", subdomain],
    enabled: enabled && can("PLATFORM_BLOG_READ"),
    staleTime: 60_000,
    queryFn: () => fetchQuery<{ blogPosts: { posts: { slug: string }[] } }>({ query: LATEST }).then((data) => data.blogPosts.posts[0]?.slug ?? null),
  });
  return query.data ?? null;
}

export function useBuilderBlogPosts(search: string, selected: string[]) {
  const fetchQuery = useFetch();
  const { subdomain, can } = usePlatform();
  return useQuery({
    queryKey: ["builder-blog-posts", subdomain, search, selected],
    enabled: can("PLATFORM_BLOG_READ"),
    queryFn: () =>
      fetchQuery<{ blogPosts: { posts: { id: string; title: string; state: string }[] } }>({
        query: POSTS,
        variables: { input: { filter: "published", search: search.trim() || undefined, limit: 30, selected: selected.length ? selected : undefined } },
      }).then((data) => data.blogPosts.posts),
  });
}

export function useBuilderBlogCategories() {
  const fetchQuery = useFetch();
  const { subdomain, can } = usePlatform();
  return useQuery({
    queryKey: ["builder-blog-categories", subdomain],
    enabled: can("PLATFORM_BLOG_READ"),
    queryFn: () =>
      fetchQuery<{ blogTaxonomy: { categories: { id: string; name: string; postsCount: number }[] } }>({ query: CATEGORIES }).then((data) => data.blogTaxonomy.categories),
  });
}
