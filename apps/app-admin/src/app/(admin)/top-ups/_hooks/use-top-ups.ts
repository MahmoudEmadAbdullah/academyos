"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import REVIEW_TOP_UP_REQUEST from "../_graphql/review-top-up-request";
import TOP_UP_COUNTS from "../_graphql/top-up-counts";
import TOP_UP_REQUESTS from "../_graphql/top-up-requests";
import type {
  EnumKey,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus as TopUpStatusEnum,
} from "@academyos/enums";

export type TopUpStatus = EnumKey<typeof TopUpStatusEnum>;

export type TopUpRequest = {
  _id: string;
  amountMinor: number;
  approvedMinor: number | null;
  status: TopUpStatus;
  purpose: EnumKey<typeof TopUpPurpose>;
  senderNumber: string;
  reference: string | null;
  rejectReason: string | null;
  planKey: string | null;
  planPeriod: EnumKey<typeof SubscriptionPeriod> | null;
  platform: string | null;
  promoCode: string | null;
  promoDiscountMinor: number | null;
  proofUrl: string | null;
  createdAt: string;
  reviewedAt: string | null;
  methodNumber: string;
  methodLabel: { ar: string; en: string };
  user: { _id: string; name: string; email: string | null; phone: string | null } | null;
};

export type ReviewResult = {
  message: string;
  balanceMinor: number | null;
  subscribed: boolean;
  subscribeError: string | null;
};

export const TOP_UPS_PAGE_SIZE = 20;

export function useTopUpRequests(status: TopUpStatus | null, page: number) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["top-ups", "list", status, page],
    queryFn: () =>
      fetchQuery<{ topUpRequests: { total: number; requests: TopUpRequest[] } }>({
        query: TOP_UP_REQUESTS,
        variables: { status, page, limit: TOP_UPS_PAGE_SIZE },
      }).then((data) => data.topUpRequests),
    placeholderData: (previous) => previous,
  });
}

export function useTopUpCounts() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["top-ups", "counts"],
    queryFn: () =>
      fetchQuery<Record<"pending" | "approved" | "rejected" | "cancelled", { total: number }>>({ query: TOP_UP_COUNTS }).then(
        (data): Record<TopUpStatus, number> => ({
          AWAITING_REVIEW: data.pending.total,
          APPROVED: data.approved.total,
          REJECTED: data.rejected.total,
          CANCELLED: data.cancelled.total,
        }),
      ),
  });
}

export function useReviewTopUp() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { request: string; approve: boolean; approvedMinor?: number; rejectReason?: string }) =>
      fetchQuery<{ reviewTopUpRequest: ReviewResult }>({ query: REVIEW_TOP_UP_REQUEST, variables: { input } }).then(
        (data) => data.reviewTopUpRequest,
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["top-ups"] }),
  });
}
