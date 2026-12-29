"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import LEARNING_OVERVIEW from "../_graphql/queries/learning-overview";
import type { AnalyticsPeriod } from "./use-platform-analytics";
import type { EnumKey, ExamDelivery, ExamKind } from "@academyos/enums";

export type LearningOverview = {
  totals: { exams: number; homework: number; graded: number; pending: number; average: number | null; readyUnreleased: number };
  exams: {
    exam: string;
    title: string;
    kind: EnumKey<typeof ExamKind>;
    delivery: EnumKey<typeof ExamDelivery>;
    closesAt: string | null;
    submitted: number;
    graded: number;
    pending: number;
    average: number | null;
    open: boolean;
    readyUnreleased: boolean;
    weakestTag: string | null;
    weakestRate: number | null;
  }[];
  tags: { tag: string; questions: number; graded: number; successRate: number | null }[];
  students: { platformAccount: string; name: string; average: number; exams: number }[];
};

export function useLearningOverview(period: AnalyticsPeriod) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["learning-overview", subdomain, period],
    queryFn: () => fetchQuery<{ learningOverview: LearningOverview }>({ query: LEARNING_OVERVIEW, variables: { period } }).then((data) => data.learningOverview),
  });
}
