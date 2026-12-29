"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";
import { FAQ_PAGES } from "@academyos/constants";

export { FAQ_PAGES };

const SITE_FAQ = `
  query SiteFaq {
    siteFaq {
      categories { key title { ar en } pages order active createdAt }
      items { key category question { ar en } answer { ar en } order active createdAt }
    }
  }
`;

const SAVE_CATEGORY = `mutation SaveFaqCategory($input: AdminSaveFaqCategoryInput!) { saveFaqCategory(input: $input) { success message category { key } } }`;
const SAVE_ITEM = `mutation SaveFaqItem($input: AdminSaveFaqItemInput!) { saveFaqItem(input: $input) { success message item { key } } }`;
const DELETE_CATEGORY = `mutation DeleteFaqCategory($key: String!) { deleteFaqCategory(key: $key) { success message } }`;
const DELETE_ITEM = `mutation DeleteFaqItem($key: String!) { deleteFaqItem(key: $key) { success message } }`;

export type Localized = { ar: string; en: string };

export type FaqPage = (typeof FAQ_PAGES)[number];

export type FaqCategory = { key: string; title: Localized; pages: FaqPage[]; order: number; active: boolean; createdAt: string | null };
export type FaqItem = { key: string; category: string; question: Localized; answer: Localized; order: number; active: boolean; createdAt: string | null };

export type FaqCategoryInput = { key: string; title: Localized; pages: FaqPage[]; order: number; active: boolean; create?: boolean };
export type FaqItemInput = { key: string; category: string; question: Localized; answer: Localized; order: number; active: boolean; create?: boolean };

export function useFaq() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["faq"],
    queryFn: () => fetchQuery<{ siteFaq: { categories: FaqCategory[]; items: FaqItem[] } }>({ query: SITE_FAQ }).then((data) => data.siteFaq),
  });
}

export function useFaqActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["faq"] });
  return {
    saveCategory: useMutation({ mutationFn: (input: FaqCategoryInput) => fetchQuery({ query: SAVE_CATEGORY, variables: { input } }), onSuccess }),
    saveItem: useMutation({ mutationFn: (input: FaqItemInput) => fetchQuery({ query: SAVE_ITEM, variables: { input } }), onSuccess }),
    removeCategory: useMutation({ mutationFn: (key: string) => fetchQuery({ query: DELETE_CATEGORY, variables: { key } }), onSuccess }),
    removeItem: useMutation({ mutationFn: (key: string) => fetchQuery({ query: DELETE_ITEM, variables: { key } }), onSuccess }),
  };
}

export function newFaqKey(text: string, taken: string[]): string {
  const base =
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/, "") || "faq";
  let key = base.length < 2 ? `${base}-faq` : base;
  for (let index = 2; taken.includes(key); index++) key = `${base}-${index}`;
  return key;
}

export const PAGE_SIZE = 20;

export function paginate<T>(rows: T[], page: number) {
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  return {
    data: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE),
    pagination: { page: current, limit: PAGE_SIZE, totalItems: rows.length, totalPages, hasNext: current < totalPages, hasPrev: current > 1 },
  };
}
