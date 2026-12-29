export const ANALYTICS_TABS = ["numbers", "courses", "learning", "blog", "insight", "activity"] as const;

export type AnalyticsTab = (typeof ANALYTICS_TABS)[number];

// Called from a server component, so this file must not be "use client".
export const toAnalyticsTab = (value: unknown): AnalyticsTab =>
  ANALYTICS_TABS.includes(value as AnalyticsTab) ? (value as AnalyticsTab) : "numbers";
