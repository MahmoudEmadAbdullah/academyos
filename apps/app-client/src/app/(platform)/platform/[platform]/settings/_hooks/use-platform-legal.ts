"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PLATFORM_LEGAL_PAGES from "../_graphql/legal/platform-legal-pages";
import PLATFORM_LEGAL_TEMPLATE from "../_graphql/legal/platform-legal-template";
import SAVE_PLATFORM_LEGAL_PAGE from "../_graphql/legal/save-platform-legal-page";
import SET_PLATFORM_LEGAL_PAGE_PUBLISHED from "../_graphql/legal/set-platform-legal-page-published";

import type { PlatformLegalKey } from "./legal-pages";

export { LEGAL_LIMITS, PLATFORM_LEGAL_KEYS, isLegalKey, type PlatformLegalKey } from "./legal-pages";

export type LegalSection = { id: string | null; title: string; body: string };

export type PlatformLegalPage = {
  key: PlatformLegalKey;
  published: boolean;
  title: string;
  headline: string;
  lead: string;
  sections: { id: string; title: string; body: string }[];
  contentUpdatedAt: string;
  updatedBy: { _id: string; name: string } | null;
};

export type PlatformLegalRow = { key: PlatformLegalKey; href: string; page: PlatformLegalPage | null };

export type LegalPageInput = {
  key: PlatformLegalKey;
  title: string;
  headline: string;
  lead: string;
  sections: LegalSection[];
};

export type LegalTemplate = Omit<LegalPageInput, "key" | "sections"> & { sections: { title: string; body: string }[] };

type PagesResult = { locale: string; pages: PlatformLegalRow[] };

const queryKey = (subdomain: string) => ["platform-legal", subdomain];

export function usePlatformLegalPages() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: queryKey(subdomain),
    queryFn: () =>
      fetchQuery<{ platformLegalPages: PagesResult }>({ query: PLATFORM_LEGAL_PAGES }).then((data) => data.platformLegalPages),
  });
}

export function useLegalTemplate() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (key: PlatformLegalKey) =>
      fetchQuery<{ platformLegalTemplate: LegalTemplate }>({ query: PLATFORM_LEGAL_TEMPLATE, variables: { key } }).then(
        (data) => data.platformLegalTemplate,
      ),
  });
}

function useWritePage() {
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return (page: PlatformLegalPage) =>
    queryClient.setQueryData<PagesResult>(queryKey(subdomain), (current) =>
      current ? { ...current, pages: current.pages.map((row) => (row.key === page.key ? { ...row, page } : row)) } : current,
    );
}

export function useSaveLegalPage() {
  const fetchQuery = useFetch();
  const write = useWritePage();
  return useMutation({
    mutationFn: (input: LegalPageInput) =>
      fetchQuery<{ savePlatformLegalPage: { page: PlatformLegalPage } }>({ query: SAVE_PLATFORM_LEGAL_PAGE, variables: { input } }).then(
        (data) => data.savePlatformLegalPage.page,
      ),
    onSuccess: write,
  });
}

export function useSetLegalPublished() {
  const fetchQuery = useFetch();
  const write = useWritePage();
  return useMutation({
    mutationFn: ({ key, published }: { key: PlatformLegalKey; published: boolean }) =>
      fetchQuery<{ setPlatformLegalPagePublished: { page: PlatformLegalPage } }>({ query: SET_PLATFORM_LEGAL_PAGE_PUBLISHED, variables: { key, published } }).then(
        (data) => data.setPlatformLegalPagePublished.page,
      ),
    onSuccess: write,
  });
}
