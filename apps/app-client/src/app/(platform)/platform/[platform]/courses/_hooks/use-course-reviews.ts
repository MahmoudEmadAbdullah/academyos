"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import COURSE_REVIEWS from "../_graphql/queries/course-reviews";
import MODERATE_COURSE_REVIEW from "../_graphql/mutations/moderate-course-review";
import type { CourseReviewStatus as CourseReviewStatusEnum, EnumKey } from "@academyos/enums";

export type CourseReviewStatus = EnumKey<typeof CourseReviewStatusEnum>;
export const COURSE_REVIEW_STATUSES: CourseReviewStatus[] = ["PENDING", "APPROVED", "HIDDEN"];

export type CourseReview = {
  _id: string;
  rating: number;
  comment: string;
  status: CourseReviewStatus;
  completed: boolean;
  student: { _id: string; name: string | null; phone: string | null } | null;
  course: { _id: string; title: string; slug: string } | null;
  createdAt: string;
  updatedAt: string;
  moderatedAt: string | null;
};

export type CourseReviewsPage = {
  reviews: CourseReview[];
  counts: { pending: number; approved: number; hidden: number };
  rating: { count: number; average: number | null; breakdown: number[] };
  total: number;
  page: number;
  pages: number;
};

export type CourseReviewsFilter = { status: CourseReviewStatus; course: string | null; search: string; page: number };

export function useCourseReviews(filter: CourseReviewsFilter, options: { enabled?: boolean } = {}) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  return useQuery({
    queryKey: ["course-reviews", subdomain, filter],
    enabled: options.enabled ?? true,
    placeholderData: keepPreviousData,
    queryFn: () =>
      fetchQuery<{ courseReviews: CourseReviewsPage }>({
        query: COURSE_REVIEWS,
        variables: {
          input: { status: filter.status, course: filter.course || undefined, search: filter.search.trim() || undefined, page: filter.page },
        },
      }).then((data) => data.courseReviews),
  });
}

export function useModerateCourseReview() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const { subdomain } = usePlatform();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CourseReviewStatus }) =>
      fetchQuery({ query: MODERATE_COURSE_REVIEW, variables: { id, status } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["course-reviews", subdomain] }),
  });
}
