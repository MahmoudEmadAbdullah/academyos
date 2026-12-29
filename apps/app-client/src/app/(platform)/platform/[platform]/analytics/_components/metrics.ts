import {
  type TablerIcon,
  IconCash,
  IconCoins,
  IconChecks,
  IconEye,
  IconClick,
  IconReceipt2,
  IconTrophy,
  IconUserPlus,
  IconUsers,
} from "@easy-edu/icons";

import type { AnalyticsTotals } from "../_hooks/use-platform-analytics";

export type Metric = {
  key:
    | "visits"
    | "courseViews"
    | "enrollments"
    | "revenue"
    | "totalRevenue"
    | "newStudents"
    | "paidOrders"
    | "lessonsCompleted"
    | "coursesCompleted";
  icon: TablerIcon;
  event?: string;
};

export const METRICS: Metric[] = [
  { key: "visits", icon: IconClick, event: "session_started" },
  { key: "courseViews", icon: IconEye, event: "course_viewed" },
  { key: "enrollments", icon: IconUserPlus, event: "enrollment_granted" },
  { key: "revenue", icon: IconCash },
  { key: "newStudents", icon: IconUsers, event: "student_registered" },
  { key: "paidOrders", icon: IconReceipt2, event: "order_paid" },
  { key: "lessonsCompleted", icon: IconChecks, event: "lesson_completed" },
  { key: "coursesCompleted", icon: IconTrophy, event: "course_completed" },
];

export const FUNNEL = [
  { key: "visits", event: "session_started" },
  { key: "courseViews", event: "course_viewed" },
  { key: "checkouts", event: "checkout_started" },
  { key: "enrollments", event: "enrollment_granted" },
] as const;

const TOTAL_REVENUE: Metric = { key: "totalRevenue", icon: IconCoins };

export const metricsFor = (totals: AnalyticsTotals | null | undefined): Metric[] => {
  if (totals?.tuitionMinor == null) return METRICS;
  const at = METRICS.findIndex((metric) => metric.key === "revenue");
  return [...METRICS.slice(0, at), TOTAL_REVENUE, ...METRICS.slice(at)];
};

export const valueOf = (metric: Metric, totals: AnalyticsTotals): number =>
  metric.event
    ? (totals.counts[metric.event] ?? 0)
    : metric.key === "totalRevenue"
      ? totals.revenueMinor + (totals.tuitionMinor ?? 0)
      : totals.revenueMinor;

export const changeOf = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
