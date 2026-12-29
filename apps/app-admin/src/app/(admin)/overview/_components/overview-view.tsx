"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconChevronLeft, IconReceipt2 } from "@easy-edu/icons";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";
import { TeamToggle } from "@/components/custom/team-toggle";
import { useAdmin } from "@/components/providers/components/admin.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useDateFormat } from "@academyos/frontend-shared/hooks/core/use-date-format";
import { useNavCounts } from "@/hooks/core/use-nav-counts";
import { ADMIN_PAGES } from "@/lib/constants/navigation.constant";

import {
  OVERVIEW_MAX_DAYS,
  OVERVIEW_PERIODS,
  type OverviewRange,
  cairoToday,
  presetRange,
  rangeLength,
  shiftDay,
  useAdminOverview,
} from "../_hooks/use-admin-overview";
import { KpiCard } from "./kpi-card";
import { METRICS } from "./metrics";
import { PlansDonut } from "./plans-donut";
import { TrendChart } from "./trend-chart";

export function OverviewView() {
  const t = useTranslations("overview");
  const nav = useTranslations("nav");
  const format = useFormatter();
  const date = useDateFormat();
  const { user, access, can } = useAdmin();
  const counts = useNavCounts();

  const [range, setRange] = useState<OverviewRange>(() => presetRange(14));
  const [includeInternal, setIncludeInternal] = useState(false);
  const overview = useAdminOverview(range, includeInternal);
  const today = cairoToday();
  const preset = range.to === today ? rangeLength(range) : null;

  const pick = (edge: "from" | "to", value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return;
    const next = { ...range, [edge]: value };
    if (next.from > next.to) next[edge === "from" ? "to" : "from"] = value;
    if (rangeLength(next) > OVERVIEW_MAX_DAYS) {
      if (edge === "from") next.to = shiftDay(next.from, OVERVIEW_MAX_DAYS - 1);
      else next.from = shiftDay(next.to, -(OVERVIEW_MAX_DAYS - 1));
    }
    setRange(next);
  };
  const data = overview.data;

  const cards = METRICS.flatMap((meta) => {
    const metric = data?.metrics.find((item) => item.key === meta.key);
    return metric ? [{ meta, metric }] : [];
  });
  const pending = counts.topUps ?? 0;
  const pages = ADMIN_PAGES.filter((page) => page.href !== "/overview" && (!page.scope || can(page.scope)));

  const day = (value: string | undefined) => (value ? date.long(`${value}T12:00:00`) : "");

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border bg-gradient-to-b from-secondary/60 to-card p-6">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title", { name: user.fullname })}</h1>
          <p className="text-sm text-muted-foreground">
            {data ? t("range", { from: day(data.days[0]), to: day(data.days[data.days.length - 1]) }) : t("subtitle")}
          </p>
          <p className="text-sm">
            <span className="text-muted-foreground">{t("role")} </span>
            <span className="font-semibold text-primary">{access.roleName}</span>
          </p>
        </div>

        {overview.enabled && (
          <div className="flex flex-wrap items-end gap-3">
            {(["from", "to"] as const).map((edge) => (
              <label key={edge} className="space-y-1 text-xs text-muted-foreground">
                <span className="block">{t(`period.${edge}`)}</span>
                <Input
                  type="date"
                  value={range[edge]}
                  max={today}
                  onChange={(event) => pick(edge, event.target.value)}
                  className="h-9 w-40 bg-background text-sm text-foreground"
                />
              </label>
            ))}

            <div className="flex rounded-lg border bg-background p-0.5 text-sm" role="group" aria-label={t("period.label")}>
              {OVERVIEW_PERIODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={preset === item}
                  onClick={() => setRange(presetRange(item))}
                  className={cn(
                    "rounded-md px-3 py-1.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    preset === item ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t("period.days", { count: item })}
                </button>
              ))}
            </div>

            <TeamToggle checked={includeInternal} onChange={setIncludeInternal} team={data} />
          </div>
        )}
      </section>

      {pending > 0 && (
        <Link href="/top-ups" className="flex items-center gap-4 rounded-2xl border bg-card p-5 transition-colors hover:bg-muted/40">
          <IconBadge icon={IconReceipt2} size="md" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t("pendingTopUps", { count: pending })}</p>
            <p className="text-sm text-muted-foreground">{t("pendingTopUpsHint")}</p>
          </div>
          <IconChevronLeft className="size-4 text-muted-foreground ltr:rotate-180" aria-hidden="true" />
        </Link>
      )}

      {overview.enabled &&
        (overview.isPending ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-40 rounded-2xl" />
              ))}
            </div>
            <div className="grid gap-4 xl:grid-cols-3">
              <Skeleton className="h-96 rounded-2xl xl:col-span-2" />
              <Skeleton className="h-96 rounded-2xl" />
            </div>
          </>
        ) : overview.isError || !data ? (
          <section className="rounded-2xl border bg-card">
            <div className="flex flex-col items-center gap-3 py-14 text-center">
              <IconBadge icon={IconAlertTriangle} size="lg" />
              <p className="font-medium">{t("errorTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("error")}</p>
              <Button variant="outline" size="sm" onClick={() => overview.refetch()}>
                {t("retry")}
              </Button>
            </div>
          </section>
        ) : (
          <div className={cn("space-y-6 transition-opacity", overview.isPlaceholderData && "opacity-60")}>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {cards.map(({ meta, metric }) => (
                <KpiCard
                  key={meta.key}
                  label={t(`metric.${meta.key}`)}
                  value={format.number(metric.unit === "money" ? metric.total / 100 : metric.total, { maximumFractionDigits: 2 })}
                  unit={metric.unit === "money" ? t("currency") : undefined}
                  total={metric.total}
                  previous={metric.previous}
                  series={metric.series}
                  icon={meta.icon}
                />
              ))}
            </section>

            <div className="grid gap-4 xl:grid-cols-3">
              <div className={data.plans ? "xl:col-span-2" : "xl:col-span-3"}>
                <TrendChart days={data.days} metrics={data.metrics} />
              </div>
              {data.plans && <PlansDonut plans={data.plans} />}
            </div>
          </div>
        ))}

      {pages.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold">{t("quickAccess")}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className="flex h-full items-center gap-4 rounded-2xl border bg-card p-5 outline-none transition-colors hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <IconBadge icon={page.icon} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{nav(page.labelKey)}</p>
                    <p className="text-sm text-muted-foreground">{t(`about.${page.labelKey}`)}</p>
                  </div>
                  <IconChevronLeft className="size-4 shrink-0 text-muted-foreground ltr:rotate-180" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
