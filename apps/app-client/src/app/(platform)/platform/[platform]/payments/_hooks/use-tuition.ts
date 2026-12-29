"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import {
  COLLECT_TUITION,
  DELETE_TUITION_PRICE,
  REVERSE_TUITION_PAYMENT,
  SAVE_TUITION_PRICE,
  SET_TUITION_DISCOUNT,
  TUITION_PRICES,
  TUITION_SEARCH,
  TUITION_STUDENT,
} from "../_graphql/tuition";
import type { EnumKey, TuitionKind as TuitionKindEnum } from "@academyos/enums";

export type TuitionKind = EnumKey<typeof TuitionKindEnum>;
export type TuitionPriceKind = Exclude<TuitionKind, "ONCE">;
export type ChargeState = "decision" | "waived" | "paid" | "partial" | "due";

export type TuitionRef = { _id: string; name: string };
export type TuitionPrice = { _id: string; kind: TuitionPriceKind; amountMinor: number; course: TuitionRef | null; group: TuitionRef | null };

export type TuitionCharge = {
  _id: string;
  kind: TuitionKind;
  label: string | null;
  subscription: string | null;
  dueOn: string | null;
  month: string | null;
  sessionAt: string | null;
  course: TuitionRef | null;
  group: TuitionRef | null;
  amountMinor: number;
  discountMinor: number;
  discountReason: string | null;
  paidMinor: number;
  remainingMinor: number;
  state: ChargeState;
  joinedOn: string | null;
  currency: string;
};

export type TuitionPayment = {
  _id: string;
  receiptNo: number;
  amountMinor: number;
  currency: string;
  createdAt: string;
  collectedBy: string | null;
  reversedAt: string | null;
  reverseReason: string | null;
  closed: boolean;
  lines: { charge: string; label: string; month: string | null; sessionAt: string | null; amountMinor: number }[];
};

export type TuitionStudent = {
  month: string;
  currency: string | null;
  dueMinor: number;
  student: { _id: string; name: string; code: string | null; phone: string | null; guardianName: string | null; guardianPhone: string | null; groups: TuitionRef[] };
  charges: TuitionCharge[];
  payments: TuitionPayment[];
};

export function useTuitionPrices() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["tuition-prices", subdomain],
    queryFn: () =>
      fetchQuery<{ tuitionPrices: { currency: string | null; prices: TuitionPrice[] } }>({ query: TUITION_PRICES }).then((data) => data.tuitionPrices),
  });
}

export function useTuitionPriceActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["tuition-prices", subdomain] });
  return {
    save: useMutation({
      mutationFn: (input: { course: string; group: string | null; kind: TuitionPriceKind; amountMinor: number }) =>
        fetchQuery({ query: SAVE_TUITION_PRICE, variables: { input } }),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => fetchQuery({ query: DELETE_TUITION_PRICE, variables: { id } }),
      onSuccess: refresh,
    }),
  };
}

export function useTuitionSearch(search: string) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  const term = search.trim();
  return useQuery({
    queryKey: ["tuition-search", subdomain, term],
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ tuitionSearch: { students: { _id: string; name: string; code: string | null; phone: string | null }[] } }>({
        query: TUITION_SEARCH,
        variables: { search: term },
      }).then((data) => data.tuitionSearch.students),
  });
}

export function useTuitionStudent(student: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["tuition-student", subdomain, student],
    enabled: Boolean(student),
    queryFn: () => fetchQuery<{ tuitionStudent: TuitionStudent }>({ query: TUITION_STUDENT, variables: { student } }).then((data) => data.tuitionStudent),
  });
}

export function useTuitionActions(student: string | null) {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["tuition-student", subdomain, student] });
  return {
    collect: useMutation({
      mutationFn: (input: { allocations: { charge: string; amountMinor: number }[]; idempotencyKey: string }) =>
        fetchQuery<{ collectTuition: { payment: TuitionPayment } }>({
          query: COLLECT_TUITION,
          variables: { input: { student, ...input } },
        }).then((data) => data.collectTuition.payment),
      onSuccess: refresh,
    }),
    discount: useMutation({
      mutationFn: (input: { charge: string; discountMinor: number; reason: string | null }) =>
        fetchQuery({ query: SET_TUITION_DISCOUNT, variables: { charge: input.charge, discountMinor: input.discountMinor, reason: input.reason } }),
      onSuccess: refresh,
    }),
    reverse: useMutation({
      mutationFn: (input: { payment: string; reason: string }) =>
        fetchQuery({ query: REVERSE_TUITION_PAYMENT, variables: { payment: input.payment, reason: input.reason } }),
      onSuccess: refresh,
    }),
  };
}
