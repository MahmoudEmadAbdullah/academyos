"use client";

import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type {
  PlatformTheme,
  Theme,
  ThemeUpdate,
  ThemeWidget,
  UpgradeResult,
} from "@/lib/types/platforms";

import ACTIVATE_THEME from "../_graphql/mutations/activate-theme";
import UPGRADE_THEME from "../_graphql/mutations/upgrade-theme";
import PLATFORM_THEME from "../_graphql/queries/platform-theme";
import THEMES from "../_graphql/queries/themes";

type PlatformThemeResult = {
  platformTheme: PlatformTheme | null;
  widgetCatalog: ThemeWidget[] | null;
  update: ThemeUpdate | null;
};

export function useThemes() {
  const fetchQuery = useFetch();
  const locale = useLocale();
  const localize = useCallback(
    (themes: Theme[]) =>
      locale === "en"
        ? themes.map((theme) => ({
            ...theme,
            name: theme.nameEn || theme.name,
            description: theme.descriptionEn || theme.description,
            previewUrl: theme.previewUrlEn || theme.previewUrl,
          }))
        : themes,
    [locale],
  );

  return useQuery({
    queryKey: ["themes"],
    queryFn: () =>
      fetchQuery<{ themes: { data: Theme[] } }>({ query: THEMES }).then(
        (data) => data.themes.data,
      ),
    select: localize,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePlatformTheme() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-theme", subdomain],
    queryFn: () =>
      fetchQuery<{ platformTheme: PlatformThemeResult }>({
        query: PLATFORM_THEME,
      }).then((data) => data.platformTheme),
  });
}

export function useActivateTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (input: { theme: string; themeVersion?: string }) =>
      fetchQuery({ query: ACTIVATE_THEME, variables: { input } }),
    onSuccess: () => invalidateTheme(queryClient, subdomain),
  });
}

export function useUpgradeTheme() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (version?: string) =>
      fetchQuery<{ upgradeTheme: UpgradeResult }>({
        query: UPGRADE_THEME,
        variables: { version },
      }).then((data) => data.upgradeTheme),
    onSuccess: () => invalidateTheme(queryClient, subdomain),
  });
}

function invalidateTheme(
  queryClient: ReturnType<typeof useQueryClient>,
  subdomain: string,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["installed-themes", subdomain] }),
    queryClient.invalidateQueries({ queryKey: ["platform-theme", subdomain] }),
    queryClient.invalidateQueries({ queryKey: ["theme-editor", subdomain] }),
    queryClient.invalidateQueries({ queryKey: ["themes"] }),
    queryClient.invalidateQueries({ queryKey: ["theme-reviews", subdomain] }),
  ]);
}
