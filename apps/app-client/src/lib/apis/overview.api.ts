import { cache } from "react";

import { authedRequest } from "./graphql-client";
import type {
  MediaUsage,
  PlatformTheme,
  ThemeUpdate,
} from "@/lib/types/platforms";

const PARTS = {
  theme: `query OverviewTheme { platformTheme { platformTheme { _id theme themeVersion lastPublishedAt } update { available currentVersion latestVersion } } }`,
  media: `query OverviewMedia { platformMediaUsage { usage { files usedBytes quotaBytes } } }`,
  languages: `query OverviewLanguages { platformLanguages { data { _id isDefault published language { _id title nativeName code } } } }`,
  domains: `query OverviewDomains { platformDomains { data { _id domain verified enabled primary } } }`,
  students: `query OverviewStudents { platformStudentsSummary { summary { total active suspended recent } } }`,
};

export type OverviewLanguage = {
  _id: string;
  isDefault: boolean;
  published: boolean;
  language: { _id: string; title: string; nativeName: string; code: string } | null;
};

export type OverviewDomain = {
  _id: string;
  domain: string;
  verified: boolean;
  enabled: boolean;
  primary: boolean;
};

export type StudentsSummary = {
  total: number;
  active: number;
  suspended: number;
  recent: number;
};

export type PlatformOverview = {
  theme: Pick<PlatformTheme, "_id" | "theme" | "themeVersion" | "lastPublishedAt"> | null;
  themeUpdate: ThemeUpdate | null;
  media: Omit<MediaUsage, "uploadsEnabled">;
  languages: OverviewLanguage[];
  domains: OverviewDomain[];
  students: StudentsSummary;
};

export const getPlatformOverview = cache(async (): Promise<PlatformOverview> => {
  const part = <T,>(query: string, fallback: T, pick: (data: never) => T): Promise<T> =>
    authedRequest<never>(query)
      .then(pick)
      .catch((error: unknown) => {
        if (!String((error as Error)?.message ?? "").includes("الصلاحية")) console.error("[overview]", error);
        return fallback;
      });

  const [theme, media, languages, domains, students] = await Promise.all([
    part(PARTS.theme, { platformTheme: null, update: null } as { platformTheme: PlatformOverview["theme"]; update: ThemeUpdate | null }, (data: {
      platformTheme: { platformTheme: PlatformOverview["theme"]; update: ThemeUpdate | null };
    }) => data.platformTheme),
    part(PARTS.media, { files: 0, usedBytes: 0, quotaBytes: 0 } as PlatformOverview["media"], (data: { platformMediaUsage: { usage: PlatformOverview["media"] } }) => data.platformMediaUsage.usage),
    part(PARTS.languages, [] as OverviewLanguage[], (data: { platformLanguages: { data: OverviewLanguage[] } }) => data.platformLanguages.data),
    part(PARTS.domains, [] as OverviewDomain[], (data: { platformDomains: { data: OverviewDomain[] } }) => data.platformDomains.data),
    part(PARTS.students, { total: 0, active: 0, suspended: 0, recent: 0 } as StudentsSummary, (data: { platformStudentsSummary: { summary: StudentsSummary } }) => data.platformStudentsSummary.summary),
  ]);

  return { theme: theme.platformTheme, themeUpdate: theme.update, media, languages, domains, students };
});
