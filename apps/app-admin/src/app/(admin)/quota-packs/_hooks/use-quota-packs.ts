"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

const FIELDS = `key entitlement name { ar en } amount priceMinor order active`;

const QUOTA_PACKS = `query QuotaPacks { quotaPacks { packs { ${FIELDS} } } }`;
const SAVE_QUOTA_PACK = `mutation SaveQuotaPack($input: AdminSaveQuotaPackInput!) { saveQuotaPack(input: $input) { success message pack { ${FIELDS} } } }`;

export const PACK_ENTITLEMENTS = ["atlas_credits", "ai_essay_grading"] as const;

export type QuotaPack = {
  key: string;
  entitlement: string;
  name: { ar: string; en: string };
  amount: number;
  priceMinor: number;
  order: number;
  active: boolean;
};

export type QuotaPackInput = Omit<QuotaPack, "order"> & { order?: number | null };

export function useQuotaPacks() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["quota-packs"],
    queryFn: () => fetchQuery<{ quotaPacks: { packs: QuotaPack[] } }>({ query: QUOTA_PACKS }).then((data) => data.quotaPacks.packs),
  });
}

export function useSaveQuotaPack() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: QuotaPackInput) => fetchQuery({ query: SAVE_QUOTA_PACK, variables: { input } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["quota-packs"] }),
  });
}
