"use client";

import { useQuery } from "@tanstack/react-query";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useFetch } from "@/hooks/core/use-fetch";

import type { AnalyticsPeriod } from "./use-platform-analytics";

export type BlogPostPerformance = {
  id: string;
  title: string;
  slug: string;
  publishedAt: string | null;
  deleted: boolean;
  views: number;
  orders: number;
  revenueMinor: number;
  conversion: number | null;
};

export type BlogAnalytics = {
  period: AnalyticsPeriod;
  days: string[];
  views: number[];
  totals: {
    views: number;
    previousViews: number;
    orders: number;
    previousOrders: number;
    revenueMinor: number;
    previousRevenueMinor: number;
    currency: string | null;
    published: number;
  };
  posts: BlogPostPerformance[];
};

const BLOG_ANALYTICS = `
  query BlogAnalytics($period: AnalyticsPeriod) {
    blogAnalytics(period: $period) {
      data {
        period days views
        totals { views previousViews orders previousOrders revenueMinor previousRevenueMinor currency published }
        posts { id title slug publishedAt deleted views orders revenueMinor conversion }
      }
    }
  }
`;

export function useBlogAnalytics(period: AnalyticsPeriod) {
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();
  return useQuery({
    queryKey: ["blog-analytics", subdomain, period],
    queryFn: () => fetchQuery<{ blogAnalytics: { data: BlogAnalytics } }>({ query: BLOG_ANALYTICS, variables: { period } }).then((data) => data.blogAnalytics.data),
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  });
}
