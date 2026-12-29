"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import {
  CANCEL_STUDENT_SUBSCRIPTION,
  CREATE_STUDENT_SUBSCRIPTION,
  FREEZE_STUDENT_SUBSCRIPTION,
  PLATFORM_SUBSCRIPTIONS,
  SAVE_TUITION_SETTINGS,
  STUDENT_SUBSCRIPTIONS,
  SUBSCRIPTION_PLANS,
  TUITION_SETTINGS,
  UNFREEZE_STUDENT_SUBSCRIPTION,
  UPDATE_STUDENT_SUBSCRIPTION,
} from "../_graphql/subscriptions";
import type { TuitionCharge, TuitionKind, TuitionRef } from "./use-tuition";
import type {
  EntitlementScope,
  EnumKey,
  EnumValue,
  OfferScope,
  StudentSubscriptionBilling,
  StudentSubscriptionState,
  TuitionSessionAccess,
} from "@academyos/enums";

export { SUBSCRIPTION_LIMITS } from "@academyos/constants";

export type SubscriptionBilling = EnumKey<typeof StudentSubscriptionBilling>;
export type SubscriptionState = EnumValue<typeof StudentSubscriptionState>;
export type SubscriptionKind = "custom" | "group" | "online" | "grant";
export type SessionAccess = EnumKey<typeof TuitionSessionAccess>;

export type StudentSubscription = {
  _id: string;
  kind: SubscriptionKind;
  billing: SubscriptionBilling | null;
  student: string;
  studentName: string;
  studentCode: string | null;
  title: string;
  scope: EnumKey<typeof EntitlementScope>;
  courses: { _id: string; title: string; slug: string }[];
  group: TuitionRef | null;
  priceMinor: number;
  discountPercent: number;
  discountReason: string | null;
  installments: { dueOn: string; amountMinor: number }[];
  startsAt: string;
  endsOn: string | null;
  accessUntil: string | null;
  paidUntil: string | null;
  state: SubscriptionState;
  freezes: { from: string; until: string; reason: string }[];
  cancelledAt: string | null;
  cancelReason: string | null;
  note: string | null;
  currency: string | null;
  dueMinor: number;
  order: string | null;
  createdAt: string | null;
  charges?: (TuitionCharge & { label: string | null; subscription: string | null; dueOn: string | null })[];
};

export type TuitionSettings = { linkAccess: boolean; graceDays: number; sessionAccess: SessionAccess };

export type SubscriptionCounts = { total: number; active: number; overdue: number; frozen: number; expiring: number };

export type CreateSubscriptionInput = {
  students: string[];
  billing: SubscriptionBilling;
  title?: string | null;
  courses?: string[] | null;
  allCourses?: boolean | null;
  group?: string | null;
  priceMinor?: number | null;
  discountPercent?: number | null;
  discountReason?: string | null;
  installments?: { dueOn: string; amountMinor: number }[] | null;
  startsOn?: string | null;
  endsOn?: string | null;
  note?: string | null;
};

export function useStudentSubscriptions(student: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["student-subscriptions", subdomain, student],
    enabled: Boolean(student),
    queryFn: () =>
      fetchQuery<{ studentSubscriptions: { currency: string | null; graceDays: number; subscriptions: StudentSubscription[] } }>({
        query: STUDENT_SUBSCRIPTIONS,
        variables: { student },
      }).then((data) => data.studentSubscriptions),
  });
}

export function usePlatformSubscriptions(input: { state: string | null; kind: string | null; search: string; page: number }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["platform-subscriptions", subdomain, input],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ platformSubscriptions: { currency: string | null; totalFiltered: number; counts: SubscriptionCounts; subscriptions: StudentSubscription[] } }>({
        query: PLATFORM_SUBSCRIPTIONS,
        variables: { input: { state: input.state, kind: input.kind, search: input.search.trim() || null, page: input.page } },
      }).then((data) => data.platformSubscriptions),
  });
}

export type SitePlan = {
  _id: string;
  title: string;
  scope: EnumKey<typeof OfferScope>;
  courses: TuitionRef[];
  priceMinor: number;
  durationDays: number | null;
  active: boolean;
  subscribers: number;
  expiring: number;
};
export type CenterPlan = { _id: string; course: TuitionRef | null; group: TuitionRef | null; kind: TuitionKind; amountMinor: number; subscribers: number; overdue: number };

export function useSubscriptionPlans() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["subscription-plans", subdomain],
    queryFn: () =>
      fetchQuery<{ subscriptionPlans: { currency: string | null; graceDays: number; sitePlans: SitePlan[]; centerPlans: CenterPlan[] } }>({
        query: SUBSCRIPTION_PLANS,
      }).then((data) => data.subscriptionPlans),
  });
}

export function useTuitionSettings(enabled = true) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["tuition-settings", subdomain],
    enabled,
    queryFn: () => fetchQuery<{ tuitionSettings: { settings: TuitionSettings } }>({ query: TUITION_SETTINGS }).then((data) => data.tuitionSettings.settings),
  });
}

export function useSaveTuitionSettings() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  return useMutation({
    mutationFn: (input: Partial<TuitionSettings>) =>
      fetchQuery<{ saveTuitionSettings: { settings: TuitionSettings } }>({ query: SAVE_TUITION_SETTINGS, variables: { input } }).then(
        (data) => data.saveTuitionSettings.settings,
      ),
    onSuccess: (settings) => {
      queryClient.setQueryData(["tuition-settings", subdomain], settings);
      void queryClient.invalidateQueries({ queryKey: ["student-subscriptions", subdomain] });
    },
  });
}

export function useSubscriptionActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () => {
    for (const key of ["student-subscriptions", "platform-subscriptions", "tuition-student", "subscription-plans"]) {
      void queryClient.invalidateQueries({ queryKey: [key, subdomain] });
    }
  };
  type Ids = { ids: string[]; message: string };
  return {
    create: useMutation({
      mutationFn: (input: CreateSubscriptionInput) =>
        fetchQuery<{ createStudentSubscription: Ids }>({ query: CREATE_STUDENT_SUBSCRIPTION, variables: { input } }).then((data) => data.createStudentSubscription),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (input: { id: string; title?: string; priceMinor?: number; discountPercent?: number; discountReason?: string | null; setEndsOn?: boolean; endsOn?: string | null; note?: string | null }) => {
        const { id, ...rest } = input;
        return fetchQuery({ query: UPDATE_STUDENT_SUBSCRIPTION, variables: { id, input: rest } });
      },
      onSuccess: refresh,
    }),
    freeze: useMutation({
      mutationFn: (input: { id: string; from: string; until: string; reason: string }) =>
        fetchQuery({ query: FREEZE_STUDENT_SUBSCRIPTION, variables: { id: input.id, input: { from: input.from, until: input.until, reason: input.reason } } }),
      onSuccess: refresh,
    }),
    unfreeze: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: UNFREEZE_STUDENT_SUBSCRIPTION, variables: { id } }),
      onSuccess: refresh,
    }),
    cancel: useMutation({
      mutationFn: (input: { id: string; reason: string }) => fetchQuery({ query: CANCEL_STUDENT_SUBSCRIPTION, variables: input }),
      onSuccess: refresh,
    }),
  };
}
