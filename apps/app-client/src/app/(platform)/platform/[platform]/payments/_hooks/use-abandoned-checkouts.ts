"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import ABANDONED_CHECKOUTS from "../_graphql/queries/abandoned-checkouts";
import NUDGE_CHECKOUTS from "../_graphql/mutations/nudge-checkouts";
import SAVE_RETENTION_SETTINGS from "../_graphql/mutations/save-retention-settings";

export type AbandonedCheckout = {
  order: string;
  code: string;
  platformAccount: string;
  contact: { name: string; email: string | null; phone: string | null };
  title: string;
  amountMinor: number;
  currency: string;
  couponCode: string | null;
  method: { name: string; brandColor: string; brandMark: string; logo: string };
  createdAt: string;
  expired: boolean;
  lastNudgeAt: string | null;
};

export type AbandonedCheckouts = {
  autoRemind: boolean;
  cooldownDays: number;
  windowDays: number;
  summary: { count: number; amountMinor: number; recoveredCount: number; recoveredMinor: number; currency: string | null };
  checkouts: AbandonedCheckout[];
};

export type NudgeResult = { message: string; sent: number; noEmail: number; recent: number };

export function useAbandonedCheckouts() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["abandoned-checkouts", subdomain],
    queryFn: () =>
      fetchQuery<{ abandonedCheckouts: AbandonedCheckouts }>({ query: ABANDONED_CHECKOUTS }).then(
        (data) => data.abandonedCheckouts,
      ),
  });
}

export function useRecoveryActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: ["abandoned-checkouts", subdomain] });

  return {
    nudge: useMutation({
      mutationFn: (orders: string[]) =>
        fetchQuery<{ nudgeCheckouts: NudgeResult }>({ query: NUDGE_CHECKOUTS, variables: { input: { orders } } }).then(
          (data) => data.nudgeCheckouts,
        ),
      onSuccess,
    }),
    setAutoRemind: useMutation({
      mutationFn: (checkoutAutoRemind: boolean) =>
        fetchQuery({ query: SAVE_RETENTION_SETTINGS, variables: { input: { checkoutAutoRemind } } }),
      onSuccess,
    }),
  };
}
