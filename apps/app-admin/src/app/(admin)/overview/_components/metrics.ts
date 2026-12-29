import { type TablerIcon, IconBackpack, IconCreditCard, IconSchool, IconUsers, IconWallet } from "@easy-edu/icons";

export type MetricMeta = { key: string; icon: TablerIcon; color: string; onColor: string };

export const METRICS: MetricMeta[] = [
  { key: "users", icon: IconUsers, color: "var(--series-1)", onColor: "#fff" },
  { key: "platforms", icon: IconSchool, color: "var(--series-2)", onColor: "#121824" },
  { key: "students", icon: IconBackpack, color: "var(--series-4)", onColor: "#fff" },
  { key: "subscriptions", icon: IconCreditCard, color: "var(--series-3)", onColor: "#fff" },
  { key: "topUps", icon: IconWallet, color: "var(--foreground)", onColor: "var(--background)" },
];

export const PLAN_COLORS: Record<string, string> = {
  trial: "var(--series-neutral)",
  nawa: "var(--series-1)",
  kayan: "var(--series-2)",
  sarh: "var(--series-3)",
};
export const PLAN_FALLBACK_COLOR = "var(--series-4)";

export const OVERVIEW_CURRENCY = "EGP";

export function changeRatio(total: number, previous: number): number | null {
  if (!previous) return total ? null : 0;
  return (total - previous) / previous;
}
