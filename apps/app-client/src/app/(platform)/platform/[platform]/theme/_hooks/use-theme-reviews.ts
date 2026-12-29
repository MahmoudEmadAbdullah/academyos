"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import DELETE_THEME_REVIEW from "../_graphql/mutations/delete-theme-review";
import SAVE_THEME_REVIEW from "../_graphql/mutations/save-theme-review";
import THEME_REVIEWS from "../_graphql/queries/theme-reviews";

export type ThemeReview = { _id: string; rating: number; comment: string; platformName: string; mine: boolean; updatedAt: string | null };
export type ThemeReviews = {
  canReview: boolean;
  rating: { average: number; count: number; distribution: number[] };
  myReview: ThemeReview | null;
  reviews: ThemeReview[];
  pagination: { page: number; totalPages: number; totalItems: number; hasNext: boolean };
};

export const REVIEW_COMMENT_MAX = 600;

export function useThemeReviews(themeId: string | null, page: number) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["theme-reviews", subdomain, themeId, page],
    enabled: Boolean(themeId),
    placeholderData: keepPreviousData,
    queryFn: () => fetchQuery<{ themeReviews: ThemeReviews }>({ query: THEME_REVIEWS, variables: { theme: themeId, page } }).then((data) => data.themeReviews),
  });
}

export function useThemeReviewActions() {
  const fetchQuery = useFetch();
  const queryClient = useQueryClient();
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["theme-reviews"] });
    void queryClient.invalidateQueries({ queryKey: ["themes"] });
  };
  return {
    save: useMutation({
      mutationFn: (input: { theme: string; rating: number; comment: string }) => fetchQuery({ query: SAVE_THEME_REVIEW, variables: { input } }),
      onSuccess,
    }),
    remove: useMutation({ mutationFn: (theme: string) => fetchQuery({ query: DELETE_THEME_REVIEW, variables: { theme } }), onSuccess }),
  };
}
