"use client";

import { useQuery } from "@tanstack/react-query";

import type { DateRange } from "@/components/custom/date-range-filter";
import { useFetch } from "@/hooks/core/use-fetch";

import IMPERSONATION_LOG from "../_graphql/impersonation-log";

type Party = { _id: string; fullname: string; email: string | null; phone: string | null };

export type SupportSessionState = "pending" | "unused" | "active" | "ended";

export type SupportSession = {
  _id: string;
  admin: Party | null;
  owner: Party | null;
  subdomain: string;
  reason: string;
  state: SupportSessionState;
  ip: string | null;
  requestedAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
};

type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const SUPPORT_SESSIONS_PAGE_SIZE = 20;

export function useSupportSessions(page: number, search: string, range: DateRange) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["support-sessions", page, search, range.from, range.to],
    refetchInterval: 60_000,
    queryFn: () =>
      fetchQuery<{ impersonationLog: { data: SupportSession[]; pagination: Pagination } }>({
        query: IMPERSONATION_LOG,
        variables: {
          input: { page, limit: SUPPORT_SESSIONS_PAGE_SIZE, search: search || undefined, from: range.from || undefined, to: range.to || undefined },
        },
      }).then((data) => data.impersonationLog),
    placeholderData: (previous) => previous,
  });
}
