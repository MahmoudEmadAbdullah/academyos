"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import COURSES_PERFORMANCE from "../_graphql/queries/courses-performance";
import type { AnalyticsPeriod } from "./use-platform-analytics";
import type { CourseAccess, CourseStatus, EnumKey } from "@academyos/enums";

export type CoursePerformance = {
  course: {
    _id: string;
    title: string;
    slug: string;
    status: EnumKey<typeof CourseStatus>;
    access: EnumKey<typeof CourseAccess> | null;
  };
  lessons: number;
  viewers: number;
  viewersNotEnrolled: number;
  students: number;
  started: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  period: AnalyticsPeriod;
};

export function useCoursesPerformance(period: AnalyticsPeriod) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["courses-performance", subdomain, period],
    queryFn: () =>
      fetchQuery<{
        coursesPerformance: { data: { period: AnalyticsPeriod; courses: Omit<CoursePerformance, "period">[] } };
      }>({
        query: COURSES_PERFORMANCE,
        variables: { period },
      }).then(({ coursesPerformance: { data } }) =>
        data.courses.map((row): CoursePerformance => ({ ...row, period: data.period })),
      ),
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  });
}
