"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import type { Course, CourseStatus } from "@/lib/types/platforms";

import PLATFORM_COURSES from "../_graphql/queries/platform-courses";
import CREATE_COURSE from "../_graphql/mutations/create-course";

type CoursesPage = {
  data: Course[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

type CoursesParams = {
  page?: number;
  limit?: number;
  search?: string;
  status?: CourseStatus;
  category?: string;
  exact?: boolean;
  recent?: boolean;
  enabled?: boolean;
};

export function usePlatformCourses(params: CoursesParams) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: [
      "platform-courses",
      subdomain,
      params.page,
      params.limit,
      params.status,
      params.search,
      params.category,
      params.exact ?? false,
      params.recent ?? false,
    ],
    enabled: params.enabled ?? true,
    queryFn: () =>
      fetchQuery<{ platformCourses: CoursesPage }>({
        query: PLATFORM_COURSES,
        variables: {
          input: {
            page: params.page ?? 1,
            limit: params.limit ?? 24,
            search: params.search,
            status: params.status,
            ...(params.category === "none"
              ? { uncategorized: true }
              : params.category
                ? { category: params.category, ...(params.exact ? { exactCategory: true } : {}) }
                : {}),
            ...(params.recent ? { recent: true } : {}),
          },
        },
      }).then((data) => data.platformCourses),
    placeholderData: (previous) => previous,
  });
}

export function useCreateCourse() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: (input: { title: string; instructor: string; categories?: string[] }) =>
      fetchQuery<{ createCourse: { course: Course } }>({
        query: CREATE_COURSE,
        variables: { input },
      }).then((data) => data.createCourse.course),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-courses", subdomain] });
      queryClient.invalidateQueries({ queryKey: ["platform-instructors", subdomain] });
      queryClient.invalidateQueries({ queryKey: ["course-categories", subdomain] });
    },
  });
}
