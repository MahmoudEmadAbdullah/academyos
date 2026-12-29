"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import PLATFORM_HEALTH from "../_graphql/queries/platform-health";

export const PLATFORM_STAGES = [
  "SETUP",
  "STALLED",
  "READY",
  "FIRST_STUDENTS",
  "ACTIVE",
  "STABLE",
  "DECLINING",
  "DORMANT",
] as const;

export type PlatformStage = (typeof PLATFORM_STAGES)[number];

export type PlatformHealth = {
  stage: PlatformStage;
  metrics: {
    coursesPublished: number;
    studentsTotal: number;
    enrollments30: number;
    enrollmentsPrev30: number;
  } | null;
};

export function usePlatformHealth() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["platform-health", subdomain],
    queryFn: () =>
      fetchQuery<{ platformHealth: { data: PlatformHealth | null } }>({ query: PLATFORM_HEALTH }).then(
        (data) => data.platformHealth.data,
      ),
    staleTime: 5 * 60_000,
  });
}
