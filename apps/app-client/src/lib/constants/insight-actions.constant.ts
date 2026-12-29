import type { InsightAction } from "@academyos/constants";

export const INSIGHT_ACTION_PATHS: Record<string, string> = {
  courses: "/courses",
  offers: "/courses/offers",
  theme: "/theme",
  students: "/students",
  payment_methods: "/payments/methods",
  domains: "/settings/domains",
  analytics: "/analytics",
} satisfies Record<InsightAction, string>;

export const INSIGHT_SCORE_KEYS = ["content", "traffic", "conversion", "engagement", "completion"] as const;
