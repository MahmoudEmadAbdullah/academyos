"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { InstalledTheme } from "@/lib/types/platforms";

import INSTALLED_THEMES from "../_graphql/queries/installed-themes";
import PUBLISH_PLATFORM_THEME from "../_graphql/mutations/publish-platform-theme";
import RENAME_PLATFORM_THEME from "../_graphql/mutations/rename-platform-theme";
import DELETE_PLATFORM_THEME from "../_graphql/mutations/delete-platform-theme";
import UPGRADE_THEME from "../_graphql/mutations/upgrade-theme";

const LIBRARY_KEY = (subdomain: string) => ["installed-themes", subdomain];

export function useInstalledThemes() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  const locale = useLocale();
  const localize = useCallback(
    (items: InstalledTheme[]) =>
      items.map((item) => {
        const themeName = locale === "en" ? item.themeNameEn || item.themeName : item.themeName;
        return {
          ...item,
          name: item.named ? item.name : themeName,
          themeName,
          previewUrl: (locale === "en" && item.previewUrlEn) || item.previewUrl,
        };
      }),
    [locale],
  );

  return useQuery({
    queryKey: LIBRARY_KEY(subdomain),
    queryFn: () =>
      fetchQuery<{ installedThemes: { data: InstalledTheme[] } }>({
        query: INSTALLED_THEMES,
      }).then((data) => data.installedThemes.data),
    select: localize,
  });
}

export function usePublishPlatformTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery({ query: PUBLISH_PLATFORM_THEME, variables: { id } }),
    onSuccess: () => invalidateLibrary(queryClient, subdomain),
  });
}

export function useRenamePlatformTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (input: { id: string; name: string }) =>
      fetchQuery({ query: RENAME_PLATFORM_THEME, variables: input }),
    onMutate: async ({ id, name }) => {
      const key = LIBRARY_KEY(subdomain);
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<InstalledTheme[]>(key);

      queryClient.setQueryData<InstalledTheme[]>(key, (items) =>
        items?.map((item) => (item._id === id ? { ...item, name } : item)),
      );

      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LIBRARY_KEY(subdomain), context.previous);
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: LIBRARY_KEY(subdomain) }),
  });
}

export function useUpgradePlatformTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery({ query: UPGRADE_THEME, platformTheme: id }),
    onSuccess: () => invalidateLibrary(queryClient, subdomain),
  });
}

export function useDeletePlatformTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (id: string) =>
      fetchQuery({ query: DELETE_PLATFORM_THEME, variables: { id } }),
    onSuccess: () => invalidateLibrary(queryClient, subdomain),
  });
}

function invalidateLibrary(
  queryClient: ReturnType<typeof useQueryClient>,
  subdomain: string,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: LIBRARY_KEY(subdomain) }),
    queryClient.invalidateQueries({ queryKey: ["platform-theme", subdomain] }),
    queryClient.invalidateQueries({ queryKey: ["theme-editor", subdomain] }),
  ]);
}
