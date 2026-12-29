"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import COURSE_LEARNERS_PROGRESS from "../_graphql/queries/course-learners-progress";
import type { EnumKey, LessonKind } from "@academyos/enums";

export type LessonEngagement = {
  _id: string;
  title: string;
  kind: EnumKey<typeof LessonKind>;
  started: number;
  completed: number;
  averagePercent: number | null;
};

export type LearnerProgress = {
  platformAccount: string;
  name: string | null;
  completedLessons: number;
  lastActivityAt: string | null;
  cells: { lesson: string; percent: number; completed: boolean }[];
};

export type CourseLearnersProgress = {
  lessons: LessonEngagement[];
  learners: LearnerProgress[];
  pagination: { page: number; totalItems: number; totalPages: number; hasNext: boolean; hasPrev: boolean };
};

export const LEARNERS_PAGE_SIZE = 10;

export function useCourseLearnersProgress(course: string, page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["course-learners-progress", subdomain, course, page],
    queryFn: () =>
      fetchQuery<{
        courseLearnersProgress: {
          data: Pick<CourseLearnersProgress, "lessons" | "learners">;
          pagination: CourseLearnersProgress["pagination"];
        };
      }>({
        query: COURSE_LEARNERS_PROGRESS,
        variables: { input: { course, page, limit: LEARNERS_PAGE_SIZE } },
      }).then(({ courseLearnersProgress: { data, pagination } }) => ({ ...data, pagination }) satisfies CourseLearnersProgress),
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  });
}
