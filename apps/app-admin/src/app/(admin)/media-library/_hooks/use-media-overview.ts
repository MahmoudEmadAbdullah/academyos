"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { DateRange } from "@/components/custom/date-range-filter";
import { useFetch } from "@/hooks/core/use-fetch";

const MEDIA_OVERVIEW = `
  query MediaOverview($from: String, $to: String, $includeInternal: Boolean) {
    mediaOverview(from: $from, to: $to, includeInternal: $includeInternal) {
      days
      metrics { key total previous series }
      averageBytes
      activeDays
      dailyRate
      internalPlatforms internalUsers
    }
  }
`;

type Metric = { key: string; total: number; previous: number; series: number[] };

export type MediaOverview = {
  days: string[];
  files: Metric;
  bytes: Metric;
  averageBytes: number;
  activeDays: number;
  dailyRate: number;
  internalPlatforms: number;
  internalUsers: number;
};

const EMPTY: Metric = { key: "", total: 0, previous: 0, series: [] };

export function useMediaOverview(range: DateRange, includeInternal: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["media-library", range.from, range.to, includeInternal],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ mediaOverview: Omit<MediaOverview, "files" | "bytes"> & { metrics: Metric[] } }>({
        query: MEDIA_OVERVIEW,
        variables: { from: range.from || undefined, to: range.to || undefined, includeInternal },
      }).then(({ mediaOverview: data }): MediaOverview => ({
        days: data.days,
        files: data.metrics.find((metric) => metric.key === "files") ?? EMPTY,
        bytes: data.metrics.find((metric) => metric.key === "bytes") ?? EMPTY,
        averageBytes: data.averageBytes,
        activeDays: data.activeDays,
        dailyRate: data.dailyRate,
        internalPlatforms: data.internalPlatforms,
        internalUsers: data.internalUsers,
      })),
  });
}
