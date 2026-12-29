"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import type { LegalPageKey } from "../_lib/legal-pages";

const PAGE_FIELDS = `key title { ar en } headline { ar en } lead { ar en } sections { title { ar en } body { ar en } } sectionsCount contentUpdatedAt updatedBy { _id name }`;
const LEGAL_PAGE = `query LegalPage($key: String!) { legalPage(key: $key) { page { ${PAGE_FIELDS} } } }`;
const SAVE_LEGAL_PAGE = `mutation SaveLegalPage($input: AdminSaveLegalPageInput!) { saveLegalPage(input: $input) { success message page { ${PAGE_FIELDS} } } }`;

export type { LegalPageKey } from "../_lib/legal-pages";

export const LEGAL_LIMITS = { sections: 30, title: 120, lead: 600, body: 5000 } as const;

export type Localized = { ar: string; en: string };
export type LegalSection = { title: Localized; body: Localized };
export type LegalPage = {
  key: LegalPageKey;
  title: Localized;
  headline: Localized;
  lead: Localized;
  sections: LegalSection[];
  sectionsCount: number;
  contentUpdatedAt: string;
  updatedBy: { _id: string; name: string } | null;
};
export type LegalPageInput = Pick<LegalPage, "key" | "title" | "headline" | "lead" | "sections">;

export function useLegalPage(key: LegalPageKey) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["legal", key],
    queryFn: () => fetchQuery<{ legalPage: { page: LegalPage } }>({ query: LEGAL_PAGE, variables: { key } }).then((data) => data.legalPage.page),
  });
}

export function useSaveLegalPage() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LegalPageInput) =>
      fetchQuery<{ saveLegalPage: { page: LegalPage } }>({ query: SAVE_LEGAL_PAGE, variables: { input } }).then((data) => data.saveLegalPage.page),
    onSuccess: (page) => queryClient.setQueryData(["legal", page.key], page),
  });
}
