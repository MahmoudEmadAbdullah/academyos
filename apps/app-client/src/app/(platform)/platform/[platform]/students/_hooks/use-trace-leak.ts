"use client";

import { useMutation } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import TRACE_LEAK from "../_graphql/queries/trace-leak";
import type { EnumKey, PlatformAccountStatus } from "@academyos/enums";

export type LeakMatch = "exact" | "partial" | "fuzzy";

export type LeakSuspect = {
  platformAccount: string;
  name: string;
  email: string | null;
  phone: string;
  status: EnumKey<typeof PlatformAccountStatus>;
  joinedAt: string | null;
  match: LeakMatch;
  watchedLesson: boolean | null;
  devices: { name: string | null; userAgent: string | null; ip: string | null; lastUsedAt: string; active: boolean }[];
  views: { lesson: string; title: string; courseTitle: string | null; watchedSec: number; durationSec: number; lastWatchedAt: string | null }[];
};

export type LeakTrace = { message: string; digits: string; truncated: boolean; suspects: LeakSuspect[] };

export function useTraceLeak() {
  const fetchQuery = useFetch();
  return useMutation({
    mutationFn: (digits: string) =>
      fetchQuery<{ traceLeak: LeakTrace }>({ query: TRACE_LEAK, variables: { input: { digits } } }).then((data) => data.traceLeak),
  });
}
