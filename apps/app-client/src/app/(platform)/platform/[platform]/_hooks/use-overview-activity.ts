"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { ApiActivityTab, EnumKey } from "@academyos/enums";

const OVERVIEW_ACTIVITY = `
  query OverviewActivity($input: ApiOverviewActivityInput!) {
    overviewActivity(input: $input) {
      hasMore
      students
      entries {
        _id type area occurredAt count account subject context reason amountMinor currency support
        actor { name owner }
        changes { field before after }
      }
    }
  }
`;

export type ActivityTab = EnumKey<typeof ApiActivityTab>;
export type ActivityArea = "students" | "attendance" | "money" | "content" | "schedule" | "team" | "settings";

export type ActivityChange = { field: string; before: string | null; after: string | null };

export type ActivityEntry = {
  _id: string;
  type: string;
  area: ActivityArea;
  occurredAt: string;
  count: number;
  account: string | null;
  subject: string | null;
  context: string | null;
  reason: string | null;
  amountMinor: number | null;
  currency: string | null;
  support: boolean;
  actor: { name: string | null; owner: boolean };
  changes: ActivityChange[];
};

type Page = { entries: ActivityEntry[]; hasMore: boolean; students: boolean };

const LIMIT = 20;

export function useOverviewActivity(tab: ActivityTab) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useInfiniteQuery({
    queryKey: ["overview-activity", subdomain, tab],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ overviewActivity: Page }>({
        query: OVERVIEW_ACTIVITY,
        variables: { input: { tab, before: pageParam, limit: LIMIT } },
      }).then((data) => data.overviewActivity),
    getNextPageParam: (last) => (last.hasMore && last.entries.length ? last.entries[last.entries.length - 1].occurredAt : undefined),
    staleTime: 30_000,
  });
}
