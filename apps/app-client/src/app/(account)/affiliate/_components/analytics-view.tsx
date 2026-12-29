"use client";

import { useState } from "react";
import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAffiliate, IconCash, IconClick, IconUserCheck, IconUserPlus } from "@easy-edu/icons";
import { cn } from "cn";

import { ChangeBadge } from "@/components/common/analytics/change-badge";
import { DailyChart, Sparkline } from "@/components/common/analytics/daily-chart";
import { LtrText } from "@academyos/frontend-shared/components/custom/bidi-text";
import { IconBadge } from "@/components/custom/icon-badge";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { AFFILIATE_ROUTE } from "@/lib/constants/auth.constant";

import { ANALYTICS_RANGES, type AnalyticsRange, type AnalyticsTotals, type PayoutStatus, useAffiliateAnalytics } from "../_hooks/use-affiliate";
import { CURRENCY } from "./affiliate-view";

const METRICS = [
  { key: "clicks", icon: IconClick, money: false },
  { key: "signups", icon: IconUserPlus, money: false },
  { key: "subscribers", icon: IconUserCheck, money: false },
  { key: "earnedMinor", icon: IconCash, money: true },
] as const satisfies readonly { key: keyof AnalyticsTotals; icon: unknown; money: boolean }[];
type MetricKey = (typeof METRICS)[number]["key"];

const changeOf = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

const PAYOUT_TONE: Record<PayoutStatus, string> = {
  paid: "bg-success",
  requested: "bg-warning",
  rejected: "bg-destructive",
  cancelled: "bg-muted-foreground/40",
};

export function AnalyticsView() {
  const t = useTranslations("affiliate");
  const format = useFormatter();
  const money = useMoneyFormat();
  const [range, setRange] = useState<AnalyticsRange>(30);
  const [selected, setSelected] = useState<MetricKey>("signups");
  const query = useAffiliateAnalytics(range);
  const data = query.data;

  const display = (key: MetricKey, value: number) => (key === "earnedMinor" ? money(value, CURRENCY) : format.number(value));
  const rate = (part: number, whole: number) => (whole > 0 ? format.number(part / whole, { style: "percent", maximumFractionDigits: 1 }) : "—");

  if (query.isPending) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {METRICS.map((item) => (
            <Skeleton key={item.key} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (query.error || !data) {
    return <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{query.error?.message ?? t("loadFailed")}</p>;
  }

  if (!data.joined || !data.totals || !data.previous || !data.series) {
    return (
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconAffiliate} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{t("analytics.notJoined")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{t("analytics.notJoinedHint")}</p>
        </div>
        <Button nativeButton={false} render={<Link href={AFFILIATE_ROUTE} />}>
          {t("analytics.join")}
        </Button>
      </div>
    );
  }

  const { totals, previous, series } = data;
  const payoutTotal = data.payouts.reduce((total, row) => total + row.amountMinor, 0);
  const bestSignups = Math.max(1, ...data.codes.map((code) => code.signups));

  return (
    <div className={cn("space-y-4 transition-opacity", query.isPlaceholderData && "opacity-60")}>
      <div className="flex w-full rounded-lg bg-muted p-0.5 sm:w-fit" role="tablist" aria-label={t("analytics.rangeLabel")}>
        {ANALYTICS_RANGES.map((option) => (
          <button
            key={option}
            type="button"
            role="tab"
            aria-selected={range === option}
            onClick={() => setRange(option)}
            className={cn(
              "flex-1 whitespace-nowrap rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none",
              range === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t("analytics.lastDays", { days: option })}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {METRICS.map((item) => {
          const value = totals[item.key];
          const before = previous[item.key];
          const active = item.key === selected;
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
                <span className="truncate">{t(`analytics.metric.${item.key}`)}</span>
              </span>
              <span className="mt-2 flex items-baseline justify-between gap-2">
                <span className="truncate text-2xl font-semibold leading-[1.5]">{display(item.key, value)}</span>
                <ChangeBadge change={changeOf(value, before)} hasValue={value > 0} className="shrink-0" />
              </span>
              <span className="mt-3 block">
                <Sparkline values={series[item.key]} active={active} />
              </span>
              <span className="mt-2 block truncate text-xs text-muted-foreground">
                {item.key === "subscribers"
                  ? t("analytics.conversion", { rate: rate(totals.subscribers, totals.signups) })
                  : item.key === "signups"
                    ? t("analytics.signupRate", { rate: rate(totals.signups, totals.clicks) })
                    : t("analytics.previous", { value: display(item.key, before) })}
              </span>
            </button>
          );
        })}
      </div>

      <section className="rounded-2xl border bg-card p-4">
        <h2 className="mb-2 font-semibold">{t(`analytics.metric.${selected}`)}</h2>
        <DailyChart
          className="h-52"
          points={series.days.map((day, index) => ({ day, value: series[selected][index] }))}
          formatValue={(value) => display(selected, value)}
        />
      </section>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
        <section className="space-y-3 rounded-2xl border bg-card p-4 lg:col-span-2">
          <div>
            <h2 className="font-semibold">{t("analytics.codesTitle")}</h2>
            <p className="text-sm text-muted-foreground">
              {t("analytics.codesHint", { active: data.activeCodes, total: data.totalCodes })}
            </p>
          </div>
          <ul className="divide-y">
            {data.codes.map((code) => (
              <li key={code._id} className="space-y-1.5 py-2.5 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <LtrText className="font-mono font-semibold">{code.code}</LtrText>
                    {code.label && <Badge variant="muted">{code.label}</Badge>}
                    {!code.active && <Badge variant="muted">{t("codes.inactive")}</Badge>}
                  </p>
                  <p className="font-semibold">{money(code.earnedMinor, CURRENCY)}</p>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${(code.signups / bestSignups) * 100}%` }} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("analytics.codeLine", {
                    clicks: format.number(code.clicks),
                    signups: format.number(code.signups),
                    subscribers: format.number(code.subscribers),
                    rate: rate(code.subscribers, code.signups),
                  })}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 rounded-2xl border bg-card p-4">
          <div>
            <h2 className="font-semibold">{t("analytics.payoutsTitle")}</h2>
            <p className="text-sm text-muted-foreground">{t("analytics.payoutsHint")}</p>
          </div>
          <ul className="space-y-3">
            {data.payouts.map((row) => (
              <li key={row.status} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2">
                    <span className={cn("size-2 rounded-full", PAYOUT_TONE[row.status])} aria-hidden="true" />
                    <span className="font-medium">{t(`payout.status.${row.status}`)}</span>
                    <span className="text-muted-foreground">{t("analytics.requests", { count: row.count })}</span>
                  </span>
                  <span className="font-semibold">{money(row.amountMinor, CURRENCY)}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", PAYOUT_TONE[row.status])}
                    style={{ width: payoutTotal ? `${(row.amountMinor / payoutTotal) * 100}%` : "0%" }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
