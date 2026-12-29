"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { ActivityArea, ActivityChange } from "../../_hooks/use-overview-activity";
import PLATFORM_EVENTS from "../_graphql/queries/platform-events";
import type { EnumKey, EventActorType } from "@academyos/enums";

export const EVENT_RECORD_TYPES = ["BUSINESS", "STOREFRONT", "OPERATION"] as const;
export type EventRecordType = (typeof EVENT_RECORD_TYPES)[number];

export type PlatformEvent = {
  _id: string;
  recordType: EventRecordType;
  type: string;
  actor: { kind: EnumKey<typeof EventActorType>; id: string | null; name: string | null } | null;
  entity: { kind: string; id: string } | null;
  occurredAt: string;
  path: string | null;
  source: string | null;
  device: string | null;
  value: number | null;
  term: string | null;
  amountMinor: number | null;
  currency: string | null;
  code: string | null;
  ok: boolean | null;
  repeat: boolean;
  operation: {
    area: ActivityArea;
    account: string | null;
    subject: string | null;
    context: string | null;
    reason: string | null;
    owner: boolean;
    support: boolean;
    changes: ActivityChange[];
  } | null;
};

type EventsPage = {
  data: PlatformEvent[];
  pagination: { page: number; hasNext: boolean; totalItems: number };
};

export function usePlatformEvents(recordType: EventRecordType | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useInfiniteQuery({
    queryKey: ["platform-events", subdomain, recordType],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchQuery<{ platformEvents: EventsPage }>({
        query: PLATFORM_EVENTS,
        variables: { input: { page: pageParam, limit: 30, recordType: recordType ?? undefined } },
      }).then((data) => data.platformEvents),
    getNextPageParam: (last) => (last.pagination.hasNext ? last.pagination.page + 1 : undefined),
    staleTime: 30_000,
  });
}
