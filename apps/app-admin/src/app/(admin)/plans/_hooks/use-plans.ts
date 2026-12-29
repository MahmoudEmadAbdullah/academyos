"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useFetch } from "@/hooks/core/use-fetch";

import { CREATE_PLAN, PLANS, UPDATE_PLAN } from "../_graphql/plans";
import type {
  EntitlementKind as EntitlementKindEnum,
  EntitlementTextScope,
  EnumKey,
  PlanKind,
} from "@academyos/enums";

export type Localized = { ar: string; en: string };
export type PlanPrices = { monthly: number; quarterly: number; yearly: number };

export type EntitlementKind = EnumKey<typeof EntitlementKindEnum>;

export type PlanEntitlement = {
  key: string;
  kind: EntitlementKind;
  group: string;
  unit: string | null;
  enabled: boolean | null;
  limit: number | null;
  label: Localized;
};

export type Plan = {
  key: string;
  kind: EnumKey<typeof PlanKind>;
  order: number;
  recommended: boolean;
  visible: boolean;
  subscribers: number | null;
  name: Localized;
  description: Localized;
  prices: PlanPrices | null;
  features: Localized[];
  entitlements: PlanEntitlement[];
};

export type PlanUpdate = {
  key: string;
  name?: Localized;
  description?: Localized;
  features?: Localized[];
  prices?: PlanPrices;
  entitlements?: { key: string; enabled?: boolean; limit?: number }[];
  recommended?: boolean;
  visible?: boolean;
  order?: number;
};

type Text = { scope: EnumKey<typeof EntitlementTextScope>; key: string; order: number; label: Localized };

export function usePlans() {
  const fetchQuery = useFetch();
  return useQuery({
    queryKey: ["plans", "list"],
    queryFn: () =>
      fetchQuery<{ billingPlans: { plans: Plan[] }; entitlementTexts: { texts: Text[] } }>({ query: PLANS }).then((data) => ({
        plans: [...data.billingPlans.plans].sort((a, b) => a.order - b.order),
        groups: data.entitlementTexts.texts.filter((text) => text.scope === "GROUP").sort((a, b) => a.order - b.order),
      })),
  });
}

export function usePlanActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["plans"] });
    void queryClient.invalidateQueries({ queryKey: ["subscriptions", "grant-plans"] });
  };

  return {
    update: useMutation({ mutationFn: (input: PlanUpdate) => fetchQuery({ query: UPDATE_PLAN, variables: { input } }), onSuccess }),
    swap: useMutation({
      mutationFn: async ([first, second]: [Plan, Plan]) => {
        await fetchQuery({ query: UPDATE_PLAN, variables: { input: { key: first.key, order: second.order } } });
        await fetchQuery({ query: UPDATE_PLAN, variables: { input: { key: second.key, order: first.order } } });
      },
      onSuccess,
    }),
    create: useMutation({
      mutationFn: (input: { key: string; name: Localized; description?: Localized; prices: PlanPrices; copyFrom: string }) =>
        fetchQuery({ query: CREATE_PLAN, variables: { input } }),
      onSuccess,
    }),
  };
}

export function saving(prices: PlanPrices, period: "quarterly" | "yearly"): number | null {
  const full = prices.monthly * (period === "quarterly" ? 3 : 12);
  const ratio = full > 0 ? 1 - prices[period] / full : 0;
  return ratio > 0.005 ? ratio : null;
}
