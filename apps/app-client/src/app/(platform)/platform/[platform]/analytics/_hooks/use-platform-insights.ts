"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { LocalizedText } from "@academyos/frontend-shared/lib/utils/localized-text";

import PLATFORM_INSIGHTS from "../_graphql/queries/platform-insights";
import type { PlatformStage } from "./use-platform-health";
import type { EnumKey, InsightSeverity, InsightSource } from "@academyos/enums";

export type InsightScores = {
  overall: number | null;
  content: number | null;
  traffic: number | null;
  conversion: number | null;
  engagement: number | null;
  completion: number | null;
};

export type PlatformInsight = {
  _id: string;
  source: EnumKey<typeof InsightSource>;
  periodStart: string;
  periodEnd: string;
  stage: PlatformStage;
  scores: InsightScores;
  summary: LocalizedText | null;
  insights: { title: LocalizedText; description: LocalizedText; severity: EnumKey<typeof InsightSeverity> }[];
  recommendations: { title: LocalizedText; reason: LocalizedText; action: string | null }[];
  createdAt: string;
};

export function usePlatformInsights() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-insights", subdomain],
    queryFn: () =>
      fetchQuery<{ platformInsights: { data: PlatformInsight[] } }>({
        query: PLATFORM_INSIGHTS,
        variables: { limit: 12 },
      }).then((data) => data.platformInsights.data),
    staleTime: 60_000,
  });
}
