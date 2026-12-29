"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import ADMIN_OVERVIEW from "../_graphql/admin-overview";

export type OverviewMetric = {
  key: string;
  unit: "count" | "money";
  total: number;
  previous: number;
  series: number[];
};

export type OverviewPlan = { key: string; name: { ar: string; en: string }; count: number };

export type AdminOverview = {
  days: string[];
  metrics: OverviewMetric[];
  plans: OverviewPlan[] | null;
  internalPlatforms: number;
  internalUsers: number;
};

export const OVERVIEW_PERIODS = [7, 14, 30, 90] as const;
export type OverviewPeriod = (typeof OVERVIEW_PERIODS)[number];

export const OVERVIEW_MAX_DAYS = 92;

export type OverviewRange = { from: string; to: string };

export const cairoToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export const shiftDay = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

export const presetRange = (days: number): OverviewRange => {
  const to = cairoToday();
  return { from: shiftDay(to, -(days - 1)), to };
};

export const rangeLength = (range: OverviewRange) => Math.round((Date.parse(range.to) - Date.parse(range.from)) / 86_400_000) + 1;

export function useAdminOverview(range: OverviewRange, includeInternal: boolean) {
  const fetchQuery = useFetch();
  const { can } = useAdmin();
  const enabled = can("USERS_READ") || can("PLATFORMS_READ") || can("BILLING_READ");

  const query = useQuery({
    queryKey: ["overview", range.from, range.to, includeInternal],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ adminOverview: AdminOverview }>({ query: ADMIN_OVERVIEW, variables: { ...range, includeInternal } }).then((data) => data.adminOverview),
  });

  return { ...query, enabled };
}
