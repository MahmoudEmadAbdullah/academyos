"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import {
  CREATE_THEME_COVER_UPLOAD,
  PREVIEW_THEME_VERSION,
  SET_THEME_COVER,
  SET_THEME_HIDDEN,
  ARCHIVE_THEME,
  CREATE_THEME,
  CREATE_THEME_VERSION,
  PUBLISH_THEME_VERSION,
  SET_DEFAULT_THEME,
  THEME,
  THEMES,
  UPDATE_THEME,
  REMOVE_THEME_REVIEW,
  THEME_REVIEWS,
} from "../_graphql/themes";
import type { EnumKey, ThemeStatus as ThemeStatusEnum } from "@academyos/enums";

export {
  THEME_COVER_MAX_BYTES as COVER_MAX_BYTES,
  THEME_COVER_MIMES as COVER_MIMES,
  THEME_TAGS_MAX,
  THEME_TAG_MAX_LENGTH,
} from "@academyos/constants";

export type ThemeStatus = EnumKey<typeof ThemeStatusEnum>;
export const THEME_STATUSES: ThemeStatus[] = ["PUBLISHED", "DRAFT", "ARCHIVED"];
export const STATUS_BADGE: Record<ThemeStatus, "success" | "warning" | "muted"> = { PUBLISHED: "success", DRAFT: "warning", ARCHIVED: "muted" };

export type ThemeVersionSummary = {
  _id: string;
  version: number;
  semver: string | null;
  layoutKey: string;
  layoutVersion: string;
  status: ThemeStatus;
  publishedAt: string | null;
};

export type ThemeTag = { ar: string; en: string };
export type CoverLocale = "ar" | "en";

export type Theme = {
  _id: string;
  key: string;
  name: string;
  description: string | null;
  nameEn: string | null;
  descriptionEn: string | null;
  tags: ThemeTag[];
  demoUrl: string | null;
  status: ThemeStatus;
  isDefault: boolean;
  hidden: boolean;
  platformsUsing: number | null;
  installsCount: number;
  ratingAverage: number;
  ratingCount: number;
  coverUrl: string | null;
  hasCover: boolean;
  coverUrlEn: string | null;
  hasCoverEn: boolean;
  latestVersion: ThemeVersionSummary | null;
  createdAt: string | null;
};

export type ThemeVersion = ThemeVersionSummary & {
  platformsUsing: number | null;
  createdAt: string | null;
  widgetCatalog: { key: string; name: string; maxInstances: number | null; zones: string[] | null }[];
  pages: { key: string; title: string; slug: string; kind: string | null; sections: unknown[] }[];
};

export const versionLabel = (version: Pick<ThemeVersionSummary, "semver" | "version">) => version.semver ?? `v${version.version}`;

export type ThemeReview = { _id: string; rating: number; comment: string; updatedAt: string | null; platform: { _id: string; name: string; subdomain: string } | null };
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export function useThemeReviews(theme: string, page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["themes", "reviews", theme, page],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ themeReviews: { distribution: number[]; data: ThemeReview[]; pagination: Pagination } }>({ query: THEME_REVIEWS, variables: { theme, page } }).then(
        (data) => data.themeReviews,
      ),
  });
}

export function useThemes() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["themes", "list"],
    queryFn: () => fetchQuery<{ themes: { themes: Theme[] } }>({ query: THEMES }).then((data) => data.themes.themes),
  });
}

export function useTheme(id: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["themes", "detail", id],
    queryFn: () =>
      fetchQuery<{ theme: { theme: Theme }; themeVersions: { versions: ThemeVersion[] } }>({ query: THEME, variables: { id } }).then((data) => ({
        theme: data.theme.theme,
        versions: data.themeVersions.versions,
      })),
  });
}

export function useThemeActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["themes"] });

  return {
    create: useMutation({
      mutationFn: (input: { key: string; name: string; description?: string }) =>
        fetchQuery<{ createTheme: { theme: { _id: string } } }>({ query: CREATE_THEME, variables: { input } }).then((data) => data.createTheme.theme),
      onSuccess,
    }),
    update: useMutation({
      mutationFn: (input: {
        theme: string;
        name: string;
        description: string;
        nameEn: string;
        descriptionEn: string;
        tags: ThemeTag[];
        demoUrl: string;
      }) => fetchQuery({ query: UPDATE_THEME, variables: { input } }),
      onSuccess,
    }),
    setDefault: useMutation({ mutationFn: (theme: string) => fetchQuery({ query: SET_DEFAULT_THEME, variables: { theme } }), onSuccess }),
    archive: useMutation({ mutationFn: (theme: string) => fetchQuery({ query: ARCHIVE_THEME, variables: { theme } }), onSuccess }),
    cloneVersion: useMutation({
      mutationFn: (input: { theme: string; cloneFrom: string; bump: "patch" | "minor" | "major" }) =>
        fetchQuery({ query: CREATE_THEME_VERSION, variables: { input } }),
      onSuccess,
    }),
    setHidden: useMutation({
      mutationFn: (input: { theme: string; hidden: boolean }) => fetchQuery({ query: SET_THEME_HIDDEN, variables: { input } }),
      onSuccess,
    }),
    uploadCover: useMutation({
      mutationFn: async ({ theme, file, locale }: { theme: string; file: File; locale: CoverLocale }) => {
        const meta = { theme, mimetype: file.type, sizeInBytes: file.size };
        const { createThemeCoverUpload: upload } = await fetchQuery<{ createThemeCoverUpload: { uploadUrl: string; key: string } }>({
          query: CREATE_THEME_COVER_UPLOAD,
          variables: { input: meta },
        });
        const put = await fetch(upload.uploadUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
        if (!put.ok) throw new Error("UPLOAD_FAILED");
        return fetchQuery({ query: SET_THEME_COVER, variables: { input: { ...meta, key: upload.key, locale } } });
      },
      onSuccess,
    }),
    removeReview: useMutation({ mutationFn: (id: string) => fetchQuery({ query: REMOVE_THEME_REVIEW, variables: { id } }), onSuccess }),
    removeCover: useMutation({
      mutationFn: ({ theme, locale }: { theme: string; locale: CoverLocale }) => fetchQuery({ query: SET_THEME_COVER, variables: { input: { theme, key: null, locale } } }),
      onSuccess,
    }),
    previewVersion: useMutation({
      mutationFn: (version: string) =>
        fetchQuery<{ previewThemeVersion: { url: string; platform: string; expiresInSec: number } }>({ query: PREVIEW_THEME_VERSION, variables: { version } }).then(
          (data) => data.previewThemeVersion,
        ),
    }),
    publishVersion: useMutation({ mutationFn: (version: string) => fetchQuery({ query: PUBLISH_THEME_VERSION, variables: { version } }), onSuccess }),
  };
}

