"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import DRAFT_TRANSLATIONS from "../_graphql/mutations/draft-translations";
import SAVE_TRANSLATIONS from "../_graphql/mutations/save-translations";
import TRANSLATION_ITEM from "../_graphql/queries/translation-item";
import TRANSLATION_OVERVIEW from "../_graphql/queries/translation-overview";

import type { TranslationKind } from "./translation-kinds";
import type { EnumKey, TranslationFieldState as TranslationFieldStateEnum } from "@academyos/enums";

export { TRANSLATION_KINDS, type TranslationKind } from "./translation-kinds";

export type TranslationFieldState = EnumKey<typeof TranslationFieldStateEnum>;

export type TranslationCounts = { total: number; done: number; draft: number; outdated: number; missing: number };

export type TranslationOverviewItem = TranslationCounts & { kind: TranslationKind; id: string; title: string };

export type TranslationOverview = {
  from: string;
  to: string;
  totals: TranslationCounts;
  items: TranslationOverviewItem[];
};

export type TranslationField = {
  path: string;
  label: string;
  value: string;
  multiline: boolean;
  translation: string | null;
  state: TranslationFieldState;
};

export type TranslationEntry = { key: string; type: string; label: string; fields: TranslationField[] };

export type TranslationItem = TranslationCounts & {
  kind: TranslationKind;
  id: string;
  title: string;
  from: string;
  to: string;
  entries: TranslationEntry[];
};

export const completion = (counts: TranslationCounts): number =>
  counts.total ? Math.round((counts.done / counts.total) * 100) : 100;

export function useTranslationOverview(locale: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["translation-overview", subdomain, locale],
    enabled: Boolean(locale),
    queryFn: () =>
      fetchQuery<{ translationOverview: TranslationOverview }>({
        query: TRANSLATION_OVERVIEW,
        variables: { locale },
      }).then((data) => data.translationOverview),
  });
}

export function useTranslationItem(locale: string | null, kind: TranslationKind, id: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["translation-item", subdomain, locale, kind, id],
    enabled: Boolean(locale),
    queryFn: () =>
      fetchQuery<{ translationItem: { item: TranslationItem } }>({
        query: TRANSLATION_ITEM,
        variables: { locale, kind, id },
      }).then((data) => data.translationItem.item),
  });
}

function useItemMutation<V>(run: (variables: V) => Promise<TranslationItem>) {
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: run,
    onSuccess: (item) => {
      queryClient.setQueryData(["translation-item", subdomain, item.to, item.kind, item.id], item);
      void queryClient.invalidateQueries({ queryKey: ["translation-overview", subdomain] });
    },
  });
}

export function useSaveTranslations() {
  const fetchQuery = useFetch();
  return useItemMutation(
    (input: { locale: string; kind: TranslationKind; id: string; values: { key: string; path: string; value: string }[] }) =>
      fetchQuery<{ saveTranslations: { item: TranslationItem } }>({
        query: SAVE_TRANSLATIONS,
        variables: { input },
      }).then((data) => data.saveTranslations.item),
  );
}

export function useDraftTranslations() {
  const fetchQuery = useFetch();
  return useItemMutation(({ locale, kind, id }: { locale: string; kind: TranslationKind; id: string }) =>
    fetchQuery<{ draftTranslations: { item: TranslationItem } }>({
      query: DRAFT_TRANSLATIONS,
      variables: { locale, kind, id },
    }).then((data) => data.draftTranslations.item),
  );
}
