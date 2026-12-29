"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import {
  CLOSE_TUITION_CASH,
  CONFIRM_TUITION_CASH_CLOSE,
  REOPEN_TUITION_CASH_CLOSE,
  TUITION_CASH_CLOSE,
  TUITION_CASH_CLOSES,
  TUITION_CASH_DRAWER,
} from "../_graphql/tuition-cash";
import type { TuitionPayment } from "./use-tuition";
import type { EnumKey, TuitionCashCloseStatus } from "@academyos/enums";

export type CashCloseStatus = EnumKey<typeof TuitionCashCloseStatus>;

export type DrawerReceipt = {
  _id: string;
  receiptNo: number;
  amountMinor: number;
  createdAt: string;
  reversedAt: string | null;
  student: string | null;
  studentName: string;
  studentCode: string | null;
};

export type CashDrawer = {
  currency: string | null;
  receipts: number;
  reversed: number;
  expectedMinor: number;
  from: string | null;
  to: string | null;
  payments: DrawerReceipt[];
};

export type CashClose = {
  _id: string;
  closeNo: number;
  status: CashCloseStatus;
  collectorId: string;
  collector: string;
  currency: string;
  from: string | null;
  to: string;
  receipts: number;
  reversed: number;
  expectedMinor: number;
  countedMinor: number;
  diffMinor: number;
  denominations: { valueMinor: number; count: number }[] | null;
  note: string | null;
  confirmedAt: string | null;
  confirmedBy: string | null;
  confirmNote: string | null;
  reopenedAt: string | null;
  reopenedBy: string | null;
  reopenReason: string | null;
  actionable: boolean;
};

export type CashCloses = {
  currency: string | null;
  manager: boolean;
  overview: { month: string; pending: number; pendingMinor: number; monthCountedMinor: number; monthDiffMinor: number; monthShortCount: number } | null;
  openDrawers: { collector: string; name: string; receipts: number; expectedMinor: number; from: string | null }[];
  closes: CashClose[];
};

export type CashCloseDetails = { close: CashClose; payments: TuitionPayment[]; studentNames: string[] };

const keys = {
  drawer: (subdomain: string) => ["tuition-cash-drawer", subdomain],
  closes: (subdomain: string) => ["tuition-cash-closes", subdomain],
  close: (subdomain: string, id: string | null) => ["tuition-cash-close", subdomain, id],
};

export function useCashDrawer() {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: keys.drawer(subdomain),
    queryFn: () => fetchQuery<{ tuitionCashDrawer: CashDrawer }>({ query: TUITION_CASH_DRAWER }).then((data) => data.tuitionCashDrawer),
    refetchInterval: 30_000,
  });
}

export function useCashCloses(filter: { status: CashCloseStatus | null; collector: string | null; month: string | null }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: [...keys.closes(subdomain), filter],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ tuitionCashCloses: CashCloses }>({
        query: TUITION_CASH_CLOSES,
        variables: { input: { status: filter.status, collector: filter.collector, month: filter.month } },
      }).then((data) => data.tuitionCashCloses),
  });
}

export function useCashClose(id: string | null) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: keys.close(subdomain, id),
    enabled: Boolean(id),
    queryFn: () => fetchQuery<{ tuitionCashClose: CashCloseDetails }>({ query: TUITION_CASH_CLOSE, variables: { id } }).then((data) => data.tuitionCashClose),
  });
}

export function useCashActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: keys.drawer(subdomain) }),
      queryClient.invalidateQueries({ queryKey: keys.closes(subdomain) }),
      queryClient.invalidateQueries({ queryKey: ["tuition-cash-close", subdomain] }),
      queryClient.invalidateQueries({ queryKey: ["tuition-student", subdomain] }),
    ]);
  return {
    close: useMutation({
      mutationFn: (input: {
        countedMinor: number;
        expectedSeenMinor: number;
        denominations: { valueMinor: number; count: number }[] | null;
        note: string | null;
        idempotencyKey: string;
      }) =>
        fetchQuery<{ closeTuitionCash: CashCloseDetails }>({ query: CLOSE_TUITION_CASH, variables: { input } }).then((data) => data.closeTuitionCash),
      onSuccess: refresh,
      onError: refresh,
    }),
    confirm: useMutation({
      mutationFn: (input: { id: string; note: string | null }) =>
        fetchQuery({ query: CONFIRM_TUITION_CASH_CLOSE, variables: { id: input.id, note: input.note } }),
      onSuccess: refresh,
    }),
    reopen: useMutation({
      mutationFn: (input: { id: string; reason: string }) => fetchQuery({ query: REOPEN_TUITION_CASH_CLOSE, variables: { id: input.id, reason: input.reason } }),
      onSuccess: refresh,
    }),
  };
}

export const EGP_DENOMINATIONS = [20000, 10000, 5000, 2000, 1000, 500, 100, 50, 25];
