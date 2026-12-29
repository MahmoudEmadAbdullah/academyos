"use client";

import { useState } from "react";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import {
  type AnalyticsPeriod,
  usePlatformAnalytics,
} from "../_hooks/use-platform-analytics";
import { ChangeBadge } from "@/components/common/analytics/change-badge";
import { DailyChart, Sparkline } from "@/components/common/analytics/daily-chart";
import { CenterSection } from "./center-section";
import { FUNNEL, type Metric, changeOf, metricsFor, valueOf } from "./metrics";
import { VisitBreakdowns } from "./visit-breakdowns";
import { WeekdayChart } from "./weekday-chart";

const SIDE_EVENTS = [
  "course_published",
  "lesson_created",
  "lesson_started",
  "certificate_issued",
  "order_created",
  "order_rejected",
  "order_refunded",
] as const;

export function AnalyticsView({ period }: { period: AnalyticsPeriod }) {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const money = useMoneyFormat();

  const [selected, setSelected] = useState<Metric["key"]>("visits");

  const { data, isPending, isError, isPlaceholderData } = usePlatformAnalytics(period);

  const display = (metric: Metric, value: number) =>
    metric.event ? format.number(value) : money(value, data?.currency);

  const METRICS = metricsFor(data?.totals);
  const cols = METRICS.length % 3 === 0 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  const metric = METRICS.find((item) => item.key === selected) ?? METRICS[0];
  const empty =
    !!data && METRICS.every((item) => valueOf(item, data.totals) === 0 && valueOf(item, data.previous) === 0);

  return (
    <div className="space-y-5">

      {isError ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("error")}</p>
      ) : isPending || !data ? (
        <div className="space-y-5">
          <div className={cn("grid grid-cols-2 gap-3", cols)}>
            {METRICS.map((item) => (
              <Skeleton key={item.key} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : (
        <div className={cn("space-y-5 transition-opacity", isPlaceholderData && "opacity-60")}>
          {empty && (
            <p className="rounded-2xl border border-dashed bg-card p-4 text-sm text-muted-foreground">
              {t("emptyHint")}
            </p>
          )}

          <div className={cn("grid grid-cols-2 gap-3", cols)}>
            {METRICS.map((item) => {
              const value = valueOf(item, data.totals);
              const before = valueOf(item, data.previous);
              const active = item.key === metric.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelected(item.key)}
                  className={cn(
                    "rounded-2xl border bg-card p-4 text-start transition-colors",
                    active ? "border-primary/50 bg-secondary/50" : "hover:border-primary/30 hover:bg-secondary/40",
                  )}
                >
                  <span className="flex items-center gap-2 text-sm text-muted-foreground">
                    <item.icon className={cn("size-6", active && "text-primary")} />
                    <span className="truncate">{t(`metric.${item.key}`)}</span>
                  </span>
                  <span className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="truncate text-2xl font-semibold leading-[1.5]">{display(item, value)}</span>
                    <ChangeBadge change={changeOf(value, before)} hasValue={value > 0} className="shrink-0" />
                  </span>

                  <span className="mt-3 block">
                    <Sparkline values={data.days.map((row) => valueOf(item, row))} active={active} />
                  </span>

                  <span className="mt-2 block truncate text-xs text-muted-foreground">
                    {t("previousPeriod", { value: display(item, before) })}
                  </span>
                </button>
              );
            })}
          </div>

          <CenterSection period={period} />

          <section className="rounded-2xl border bg-card p-5">
            <header className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold">{t(`metric.${metric.key}`)}</h2>
              <p className="text-xs text-muted-foreground">{t("vsPrevious")}</p>
            </header>
            <DailyChart
              points={data.days.map((row) => ({ day: row.day, value: valueOf(metric, row) }))}
              formatValue={(value) => display(metric, value)}
            />
          </section>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5">
            <header className="mb-4">
              <h2 className="text-base font-semibold">{t("weekdayTitle")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t("weekdayHint", { metric: t(`metric.${metric.key}`) })}
              </p>
            </header>
            <WeekdayChart
              points={data.days.map((row) => ({ day: row.day, value: valueOf(metric, row) }))}
              formatValue={(value) => display(metric, value)}
            />
          </section>

            <section className="rounded-2xl border bg-card p-5">
              <h2 className="text-base font-semibold">{t("funnelTitle")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("funnelHint")}</p>
              <ol className="mt-4 space-y-3">
                {FUNNEL.map((step, index) => {
                  const value = data.totals.counts[step.event] ?? 0;
                  const top = data.totals.counts[FUNNEL[0].event] ?? 0;
                  const previous = index > 0 ? (data.totals.counts[FUNNEL[index - 1].event] ?? 0) : 0;
                  return (
                    <li key={step.key}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span>{t(`funnel.${step.key}`)}</span>
                        <span className="flex items-baseline gap-2">
                          {index > 0 && previous > 0 && (
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {format.number(value / previous, { style: "percent", maximumFractionDigits: 1 })}
                            </span>
                          )}
                          <span className="font-semibold tabular-nums">{format.number(value)}</span>
                        </span>
                      </div>
                      <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-primary transition-[width]"
                          style={{ width: `${top > 0 ? Math.min((value / top) * 100, 100) : 0}%` }}
                        />
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          <VisitBreakdowns data={data} />

          <section className="overflow-hidden rounded-2xl border bg-card">
            <h2 className="border-b px-5 py-4 text-base font-semibold">{t("activityTitle")}</h2>
            <dl className="-mb-px -me-px grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {SIDE_EVENTS.map((event) => (
                <div key={event} className="border-b border-e px-5 py-3.5">
                  <dt className="truncate text-xs text-muted-foreground">{t(`event.${event}`)}</dt>
                  <dd className="mt-1 text-lg font-semibold tabular-nums">
                    {format.number(data.totals.counts[event] ?? 0)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      )}
    </div>
  );
}
