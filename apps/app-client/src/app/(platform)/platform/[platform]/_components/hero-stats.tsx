"use client";

import { useQuery } from "@tanstack/react-query";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatformSubscription } from "@/hooks/billing/use-billing";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useFetch } from "@/hooks/core/use-fetch";

import { useOverviewPulse } from "../_hooks/use-overview-pulse";

const PUBLISHED_COURSES = `
  query HeroPublishedCourses {
    platformCourses(input: { limit: 1, status: PUBLISHED }) { pagination { totalItems } }
  }
`;

export function HeroStats() {
  const t = useTranslations("overview");
  const format = useFormatter();
  const date = useDateFormat();
  const arabic = useLocale().startsWith("ar");
  const fetchQuery = useFetch();
  const { subdomain } = usePlatform();

  const subscription = usePlatformSubscription();
  const plan = subscription.data;
  const planName = plan?.planName ? (arabic ? plan.planName.ar || plan.planName.en : plan.planName.en || plan.planName.ar) : null;
  const pulse = useOverviewPulse();
  const atRisk = {
    isPending: pulse.isPending,
    data: pulse.data?.students && pulse.data.students.atRisk != null ? { total: pulse.data.students.atRisk, high: pulse.data.students.atRiskHigh ?? 0 } : null,
  };
  const courses = useQuery({
    queryKey: ["hero-published-courses", subdomain],
    staleTime: 60_000,
    queryFn: () =>
      fetchQuery<{ platformCourses: { pagination: { totalItems: number } } }>({ query: PUBLISHED_COURSES }).then((data) => data.platformCourses.pagination.totalItems),
  });

  const stats = [
    {
      key: "atRisk",
      label: t("heroAtRisk"),
      value: atRisk.data ? format.number(atRisk.data.total) : "—",
      pending: atRisk.isPending,
      hint: atRisk.data ? (atRisk.data.high > 0 ? t("heroAtRiskHigh", { count: atRisk.data.high }) : atRisk.data.total === 0 ? t("heroAtRiskNone") : null) : null,
      alert: Boolean(atRisk.data?.high),
    },
    { key: "courses", label: t("heroCourses"), value: courses.data != null ? format.number(courses.data) : "—", pending: courses.isPending, hint: null, alert: false },
    {
      key: "plan",
      label: t("heroPlan"),
      value: planName ?? "—",
      pending: subscription.isPending,
      hint: plan?.planName ? (plan.expired ? t("heroPlanExpired") : plan.endsAt ? t("heroPlanUntil", { date: date.long(plan.endsAt) }) : null) : null,
      alert: Boolean(plan?.expired),
    },
  ];

  return (
    <dl className="grid grid-cols-2 items-start gap-x-6 gap-y-4 sm:grid-cols-[auto_auto_minmax(0,1fr)]">
      {stats.map((stat) => (
        <div key={stat.key} className={stat.key === "plan" ? "col-span-2 min-w-0 sm:col-span-1" : "min-w-0"}>
          <dt className="max-w-[7.5rem] text-xs leading-snug text-muted-foreground">{stat.label}</dt>
          <dd className="mt-1 text-xl font-bold leading-tight tabular-nums [overflow-wrap:break-word]">{stat.pending ? <Skeleton className="h-6 w-14 rounded-md" /> : stat.value}</dd>
          {stat.hint && !stat.pending && <dd className={stat.alert ? "mt-0.5 text-xs font-medium text-destructive" : "mt-0.5 text-xs text-muted-foreground"}>{stat.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
