"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import { GRANT_PLANS, GRANT_SUBSCRIPTION, SUBSCRIPTIONS } from "../_graphql/subscriptions";
import type { EnumKey, EnumValue, PlanKind, SubscriptionPeriod } from "@academyos/enums";

type Localized = { ar: string; en: string };

export type SubscriptionState = "paid" | "trial" | "expired";
export type SubscriptionFilter = SubscriptionState | "expiring";
export const SUBSCRIPTION_FILTERS: SubscriptionFilter[] = ["paid", "trial", "expiring", "expired"];

export type BillingPeriod = EnumKey<typeof SubscriptionPeriod>;
export const BILLING_PERIODS: BillingPeriod[] = ["MONTHLY", "QUARTERLY", "YEARLY"];

export type SubscriptionRow = {
  _id: string;
  planKey: string;
  planName: Localized;
  period: BillingPeriod | null;
  state: SubscriptionState;
  startsAt: string;
  endsAt: string;
  daysLeft: number;
  autoRenew: boolean;
  source: string;
  platform: { _id: string; name: string; subdomain: string; owner: { _id: string; fullname: string; email: string | null; phone: string | null } | null } | null;
};

type Counts = Record<"all" | SubscriptionFilter, number>;
type Pagination = { page: number; limit: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };

export const SUBSCRIPTIONS_PAGE_SIZE = 20;

export function useSubscriptions(page: number, filter: SubscriptionFilter | null, search: string) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["subscriptions", "list", page, filter, search],
    queryFn: () =>
      fetchQuery<{ subscriptions: { data: SubscriptionRow[]; counts: Counts; pagination: Pagination } }>({
        query: SUBSCRIPTIONS,
        variables: { input: { page, limit: SUBSCRIPTIONS_PAGE_SIZE, filter: filter ?? undefined, search: search || undefined } },
      }).then((data) => data.subscriptions),
    placeholderData: (previous) => previous,
  });
}

export type GrantPlan = { key: string; kind: EnumKey<typeof PlanKind>; order: number; name: Localized; prices: Record<EnumValue<typeof SubscriptionPeriod>, number> | null };

export function useGrantPlans(enabled: boolean) {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["subscriptions", "grant-plans"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: () =>
      fetchQuery<{ billingPlans: { plans: GrantPlan[] } }>({ query: GRANT_PLANS }).then((data) =>
        data.billingPlans.plans.filter((plan) => plan.kind === "PAID").sort((a, b) => a.order - b.order),
      ),
  });
}

export type GrantMethod = "OFFLINE" | "COMPLIMENTARY";
export type GrantInput = {
  platform: string;
  plan: string;
  period: BillingPeriod;
  method: GrantMethod;
  amountMinor: number | null;
  reason: string;
};

export function useGrantSubscription() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: GrantInput) => fetchQuery({ query: GRANT_SUBSCRIPTION, variables: { input } }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["subscriptions", "list"] }),
        queryClient.invalidateQueries({ queryKey: ["payments"] }),
      ]),
  });
}
