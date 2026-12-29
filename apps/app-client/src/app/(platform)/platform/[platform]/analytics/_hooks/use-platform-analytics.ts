"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PLATFORM_ANALYTICS from "../_graphql/queries/platform-analytics";

export const ANALYTICS_PERIODS = [
  "LAST_7_DAYS",
  "LAST_30_DAYS",
  "LAST_90_DAYS",
  "MONTH_TO_DATE",
  "YEAR_TO_DATE",
] as const;

export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

type CountRow = { type: string; count: number };
type TotalsRow = { revenueMinor: number; tuitionMinor: number | null; counts: CountRow[] };

export type AnalyticsTotals = { revenueMinor: number; tuitionMinor: number | null; counts: Record<string, number> };

export type PlatformAnalytics = {
  period: AnalyticsPeriod;
  from: string;
  to: string;
  currency: string | null;
  totals: AnalyticsTotals;
  previous: AnalyticsTotals;
  days: (AnalyticsTotals & { day: string })[];
  sources: { source: string; count: number }[];
  breakdowns: { dimension: string; rows: { key: string; count: number }[] }[];
};

const toTotals = (row: TotalsRow): AnalyticsTotals => ({
  revenueMinor: row.revenueMinor,
  tuitionMinor: row.tuitionMinor ?? null,
  counts: Object.fromEntries(row.counts.map(({ type, count }) => [type, count])),
});

export function usePlatformAnalytics(period: AnalyticsPeriod) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-analytics", subdomain, period],
    queryFn: () =>
      fetchQuery<{
        platformAnalytics: {
          data: Omit<PlatformAnalytics, "totals" | "previous" | "days"> & {
            totals: TotalsRow;
            previous: TotalsRow;
            days: (TotalsRow & { day: string })[];
          };
        };
      }>({ query: PLATFORM_ANALYTICS, variables: { period } }).then(({ platformAnalytics: { data } }) => ({
        ...data,
        totals: toTotals(data.totals),
        previous: toTotals(data.previous),
        days: data.days.map((row) => ({ day: row.day, ...toTotals(row) })),
      }) satisfies PlatformAnalytics),
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  });
}
