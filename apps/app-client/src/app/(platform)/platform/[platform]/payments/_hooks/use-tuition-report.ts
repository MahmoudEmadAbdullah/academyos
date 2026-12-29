"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import { TUITION_REPORT } from "../_graphql/tuition-report";
import type { TuitionRef } from "./use-tuition";

export type ReportLine = {
  course: TuitionRef;
  group: TuitionRef | null;
  collectedMinor: number;
  expectedMinor: number;
  paidMinor: number;
  rate: number | null;
  owing: number;
};

export type TuitionReport = {
  from: string;
  to: string;
  months: string[];
  currency: string | null;
  totals: {
    collectedMinor: number;
    receipts: number;
    previousMinor: number;
    change: number | null;
    reversedMinor: number;
    reversed: number;
    discountMinor: number;
    discounts: number;
    expectedMinor: number;
    paidOfExpectedMinor: number;
    rate: number | null;
    arrearsMinor: number;
    arrearsStudents: number;
  };
  daily: { day: string; collectedMinor: number; receipts: number }[];
  courses: ReportLine[];
  groups: ReportLine[];
  collectors: { user: string; name: string; collectedMinor: number; receipts: number; reversed: number; reversedMinor: number }[];
  discounts: {
    charge: string;
    student: string;
    studentCode: string | null;
    course: string;
    group: string | null;
    month: string | null;
    amountMinor: number;
    reason: string | null;
    by: string | null;
    at: string | null;
  }[];
  arrears: { month: string; dueMinor: number; students: number }[];
};

export function useTuitionReport(range: { from: string | null; to: string | null }) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["tuition-report", subdomain, range],
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ tuitionReport: TuitionReport }>({ query: TUITION_REPORT, variables: { input: { from: range.from, to: range.to } } }).then(
        (data) => data.tuitionReport,
      ),
  });
}
