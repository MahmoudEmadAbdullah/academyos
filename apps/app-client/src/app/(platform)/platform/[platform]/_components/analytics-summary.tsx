"use client";

import Link from "next/link";
import { IconArrowUpRight } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";

import { ChangeBadge } from "@/components/common/analytics/change-badge";
import { Sparkline } from "@/components/common/analytics/daily-chart";
import { type Metric, changeOf, metricsFor, valueOf } from "../analytics/_components/metrics";
import { usePlatformAnalytics } from "../analytics/_hooks/use-platform-analytics";

const SHOWN: Metric["key"][] = ["visits", "enrollments", "revenue", "lessonsCompleted"];

export function AnalyticsSummary({ subdomain }: { subdomain: string }) {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { data, isPending, isError } = usePlatformAnalytics("LAST_30_DAYS");

  if (isError) return null;

  const all = metricsFor(data?.totals);
  const total = all.some((metric) => metric.key === "totalRevenue");
  const metrics = all.filter((metric) => (total && metric.key === "totalRevenue") || (SHOWN.includes(metric.key) && !(total && metric.key === "revenue")));
  const href = platformHref(subdomain, "/analytics");

  return (
    <section className="space-y-3">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <h2 className="text-base font-semibold">{t("summaryTitle")}</h2>
          <p className="text-xs text-muted-foreground">{t("period.LAST_30_DAYS")}</p>
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-primary hover:bg-primary/5"
        >
          {t("details")}
          <IconArrowUpRight className="size-4 rtl:-scale-x-100" />
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {metrics.map((item) => {
          if (isPending || !data) return <Skeleton key={item.key} className="h-[7.25rem] rounded-2xl" />;

          const value = valueOf(item, data.totals);
          const before = valueOf(item, data.previous);

          return (
            <Link
              key={item.key}
              href={href}
              className="group relative overflow-hidden rounded-2xl border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-primary/8 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
              />

              <span className="relative flex items-center gap-2 text-xs text-muted-foreground">
                <item.icon className="size-5 shrink-0 text-icon transition-colors group-hover:text-primary" aria-hidden="true" />
                <span className="truncate">{t(`metric.${item.key}`)}</span>
              </span>

              <span className="relative mt-2 flex items-baseline justify-between gap-2">
                    <span className="truncate text-xl font-semibold leading-[1.5]">
                  {item.event ? format.number(value) : money(value, data.currency)}
                </span>
                <ChangeBadge change={changeOf(value, before)} hasValue={value > 0} className="shrink-0" />
              </span>

              <span className="relative mt-2 block">
                <Sparkline values={data.days.map((row) => valueOf(item, row))} active />
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
