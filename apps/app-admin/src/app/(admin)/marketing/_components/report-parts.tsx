"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconArrowNarrowLeft, IconCash, IconChartBar, IconCoin, IconReceipt, IconTarget, IconTrendingUp, IconUsers } from "@easy-edu/icons";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "cn";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { IconBadge } from "@/components/custom/icon-badge";
import { StatCard } from "@/components/custom/stat-card";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";

import type { Dimension, Metrics, Report, ReportRow } from "../_hooks/use-marketing";
import { useDimensionLabel, useMetricFormat } from "./shared";

function delta(current: number, previous: number): number | null {
  return previous > 0 ? (current - previous) / previous : null;
}

export function KpiRow({ totals, previous, loading }: { totals?: Metrics; previous?: Metrics; loading?: boolean }) {
  const t = useTranslations("marketing.kpi");
  const fmt = useMetricFormat();
  const format = useFormatter();
  const vs = (current: number, before: number | undefined) => {
    const change = before == null ? null : delta(current, before);
    return change == null ? t("noPrevious") : t("vsPrevious", { change: format.number(change, { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }) });
  };
  const m = totals;
  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
      <StatCard label={t("signups")} value={fmt.number(m?.signups ?? 0)} hint={m ? vs(m.signups, previous?.signups) : undefined} icon={IconUsers} loading={loading} />
      <StatCard
        label={t("customers")}
        value={fmt.number(m?.customers ?? 0)}
        hint={m ? t("customerRate", { rate: fmt.percent(m.customerRate) }) : undefined}
        icon={IconTarget}
        loading={loading}
      />
      <StatCard label={t("revenue")} value={fmt.money(m?.firstRevenueMinor ?? 0)} hint={m ? t("later", { amount: fmt.money(m.laterRevenueMinor) }) : undefined} icon={IconCash} loading={loading} />
      <StatCard label={t("cost")} value={fmt.money(m?.costMinor ?? 0)} hint={m ? t("cpl", { amount: fmt.money(m.cplMinor) }) : undefined} icon={IconReceipt} loading={loading} />
      <StatCard label={t("cac")} value={fmt.money(m?.cacMinor ?? null)} hint={t("cacHint")} icon={IconCoin} loading={loading} />
      <StatCard
        label={t("roas")}
        value={fmt.ratio(m?.roas ?? null)}
        hint={m ? t("roasToDate", { value: fmt.ratio(m.roasToDate) }) : undefined}
        icon={IconTrendingUp}
        tone={m?.roas != null && m.roas < 1 ? "warning" : "default"}
        loading={loading}
      />
    </section>
  );
}

export function ReportNotes({ report, minSample }: { report?: Report; minSample?: number }) {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  if (!report) return null;
  const maturing = report.totals.maturity != null && report.totals.maturity < 1;
  if (!maturing && !report.totals.lowSample && !report.lastOnly.length) return null;
  return (
    <ul className="space-y-1 rounded-xl border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
      {maturing && <li>{t("notes.maturing", { share: fmt.percent(1 - (report.totals.maturity ?? 1)), days: report.windowDays })}</li>}
      {report.totals.lowSample && <li>{t("notes.lowSample", { min: minSample ?? 30 })}</li>}
      {report.lastOnly.length > 0 && <li>{t("notes.lastOnly")}</li>}
    </ul>
  );
}

export function Funnel({ metrics }: { metrics?: Metrics }) {
  const t = useTranslations("marketing.funnel");
  const fmt = useMetricFormat();
  if (!metrics) return null;
  const steps = [
    { key: "visitors", value: metrics.visitors, rate: null as number | null },
    { key: "signups", value: metrics.signups, rate: metrics.signupRate },
    { key: "platforms", value: metrics.platforms, rate: metrics.platformRate },
    { key: "activated", value: metrics.activated, rate: metrics.activationRate },
    { key: "customers", value: metrics.customers, rate: metrics.customerRate },
  ];
  const top = Math.max(1, ...steps.map((step) => step.value));
  return (
    <section className="rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconBadge icon={IconChartBar} size="sm" />
        {t("title")}
      </h2>
      <ol className="grid gap-3 p-5 sm:grid-cols-5">
        {steps.map((step, index) => (
          <li key={step.key} className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm text-muted-foreground">{t(step.key)}</span>
              {index > 0 && <span className="text-xs tabular-nums text-muted-foreground">{fmt.percent(step.rate)}</span>}
            </div>
            <p className="text-2xl font-semibold tabular-nums">{fmt.number(step.value)}</p>
            <div className="h-2 rounded-full bg-muted">
              <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, (step.value / top) * 100)}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <p className="border-t px-5 py-3 text-xs text-muted-foreground">{t("hint")}</p>
    </section>
  );
}

export function DailyChart({ daily }: { daily: Report["daily"] }) {
  const t = useTranslations("marketing.daily");
  const format = useFormatter();
  const series = [
    { key: "signups", color: "var(--series-1)" },
    { key: "attributed", color: "var(--series-4)" },
    { key: "customers", color: "var(--series-2)" },
  ] as const;
  const tick = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
  return (
    <section className="rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconBadge icon={IconTrendingUp} size="sm" />
        {t("title")}
      </h2>
      <div className="flex flex-wrap gap-4 px-5 pt-4 text-sm">
        {series.map((item) => (
          <span key={item.key} className="flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden="true" />
            {t(item.key)}
          </span>
        ))}
      </div>
      <div className="h-72 p-5" dir="ltr" role="img" aria-label={t("title")}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={daily} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="day" tickFormatter={tick} tickLine={false} axisLine={false} tickMargin={12} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
            <YAxis width={36} allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
            <Tooltip
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as Report["daily"][number] | undefined) : undefined;
                if (!row) return null;
                return (
                  <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md" dir="auto">
                    <p className="mb-1.5 text-[11px] text-muted-foreground">{format.dateTime(new Date(`${row.day}T12:00:00`), { month: "long", day: "numeric" })}</p>
                    <ul className="space-y-1">
                      {series.map((item) => (
                        <li key={item.key} className="flex items-center gap-2 text-xs">
                          <span className="size-2 rounded-full" style={{ background: item.color }} aria-hidden="true" />
                          <span className="text-muted-foreground">{t(item.key)}</span>
                          <span className="ms-auto ps-3 font-semibold tabular-nums">{format.number(row[item.key])}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }}
            />
            {series.map((item) => (
              <Area key={item.key} type="monotone" dataKey={item.key} stroke={item.color} strokeWidth={2.25} fill={item.color} fillOpacity={0.08} dot={false} isAnimationActive={false} />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

const LOG_FILTER: Partial<Record<Dimension, string>> = { campaign: "campaign", source: "source", link: "link", heard_from: "heardFrom", segment: "segment" };

export function signupsHref(dimension: Dimension, key: string, extra?: Record<string, string>) {
  const param = LOG_FILTER[dimension];
  if (!param) return null;
  const query = new URLSearchParams({ [param]: key, ...extra });
  return `/marketing/signups?${query.toString()}`;
}

export function BreakdownTable({
  dimension,
  rows,
  truncated,
  showCost,
  showClicks,
  linkOf,
}: {
  dimension: Dimension;
  rows: ReportRow[];
  truncated?: boolean;
  showCost?: boolean;
  showClicks?: boolean;
  linkOf?: (row: ReportRow) => string | null;
}) {
  const t = useTranslations("marketing");
  const fmt = useMetricFormat();
  const labelOf = useDimensionLabel();

  const columns: DataColumn<ReportRow>[] = [
    {
      key: "label",
      label: t(`dimension.${dimension}`),
      primary: true,
      render: (row) => {
        const href = linkOf?.(row) ?? signupsHref(dimension, row.key);
        const text = labelOf(dimension, row.key, row.label);
        return (
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {href ? (
                <Link href={href} className="truncate font-medium hover:underline" dir="auto">
                  {text}
                </Link>
              ) : (
                <span className="truncate font-medium" dir="auto">
                  {text}
                </span>
              )}
              {!row.registered && row.key !== "none" && dimension === "campaign" && <Badge variant="warning">{t("unregistered")}</Badge>}
              {row.metrics.lowSample && row.key !== "none" && <Badge variant="muted">{t("smallSample")}</Badge>}
            </div>
            {row.detail && (
              <p className="truncate text-xs text-muted-foreground">
                <bdi className="font-mono">{row.detail}</bdi>
              </p>
            )}
          </div>
        );
      },
    },
    ...(showClicks
      ? ([{ key: "clicks", label: t("col.visitors"), num: true, sortValue: (row) => row.metrics.visitors, render: (row) => fmt.number(row.metrics.visitors) }] as DataColumn<ReportRow>[])
      : []),
    { key: "signups", label: t("col.signups"), num: true, sortValue: (row) => row.metrics.signups, render: (row) => <span className="font-semibold">{fmt.number(row.metrics.signups)}</span> },
    { key: "platforms", label: t("col.platforms"), num: true, sortValue: (row) => row.metrics.platformRate ?? -1, render: (row) => fmt.percent(row.metrics.platformRate) },
    { key: "activated", label: t("col.activated"), num: true, sortValue: (row) => row.metrics.activationRate ?? -1, render: (row) => fmt.percent(row.metrics.activationRate) },
    {
      key: "customers",
      label: t("col.customers"),
      num: true,
      sortValue: (row) => row.metrics.customers,
      render: (row) => (
        <span>
          {fmt.number(row.metrics.customers)} <span className="text-xs text-muted-foreground">({fmt.percent(row.metrics.customerRate)})</span>
        </span>
      ),
    },
    { key: "revenue", label: t("col.revenue"), num: true, sortValue: (row) => row.metrics.firstRevenueMinor, render: (row) => fmt.money(row.metrics.firstRevenueMinor) },
    ...(showCost
      ? ([
          { key: "cost", label: t("col.cost"), num: true, sortValue: (row) => row.metrics.costMinor, render: (row) => fmt.money(row.metrics.costMinor || null) },
          { key: "cac", label: t("col.cac"), num: true, sortValue: (row) => row.metrics.cacMinor ?? Number.MAX_SAFE_INTEGER, render: (row) => fmt.money(row.metrics.cacMinor) },
          {
            key: "roas",
            label: t("col.roas"),
            num: true,
            sortValue: (row) => row.metrics.roas ?? -1,
            render: (row) => <span className={cn(row.metrics.roas != null && row.metrics.roas < 1 && "text-warning")}>{fmt.ratio(row.metrics.roas)}</span>,
          },
        ] as DataColumn<ReportRow>[])
      : []),
  ];

  return (
    <div className="space-y-2">
      <DataTable
        columns={columns}
        data={rows}
        rowKey={(row) => row.key}
        caption={t(`dimension.${dimension}`)}
        emptyState={
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <IconBadge icon={IconChartBar} size="lg" />
            <div className="space-y-1">
              <p className="font-medium">{t("emptyTitle")}</p>
              <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
            </div>
          </div>
        }
      />
      {truncated && <p className="px-1 text-xs text-muted-foreground">{t("truncated")}</p>}
    </div>
  );
}

export function Journeys({ journeys }: { journeys: Report["journeys"] }) {
  const t = useTranslations("marketing.journeys");
  const fmt = useMetricFormat();
  const tag = (value: { source: string | null; campaign: string | null }) => [value.source ?? "—", value.campaign].filter(Boolean).join(" · ");
  return (
    <section className="rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconBadge icon={IconArrowNarrowLeft} size="sm" />
        {t("title")}
      </h2>
      {journeys.length ? (
        <ul className="divide-y">
          {journeys.map((journey, index) => (
            <li key={index} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-sm">
              <span className="font-mono text-xs" dir="ltr">
                {tag(journey.first)}
              </span>
              <IconArrowNarrowLeft className="size-4 text-muted-foreground rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
              <span className="font-mono text-xs" dir="ltr">
                {tag(journey.last)}
              </span>
              <span className="ms-auto tabular-nums text-muted-foreground">
                {t("count", { signups: fmt.number(journey.signups), customers: fmt.number(journey.customers) })}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 py-14 text-center">
          <IconBadge icon={IconArrowNarrowLeft} size="lg" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      )}
    </section>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  const t = useTranslations("marketing");
  return (
    <section className="rounded-2xl border bg-card">
      <div className="flex flex-col items-center gap-3 py-14 text-center">
        <IconBadge icon={IconAlertTriangle} size="lg" />
        <div className="space-y-1">
          <p className="font-medium">{t("errorTitle")}</p>
          <p className="max-w-sm text-sm text-muted-foreground">{message ?? t("error")}</p>
        </div>
        <button type="button" className="text-sm font-medium text-primary hover:underline" onClick={onRetry}>
          {t("retry")}
        </button>
      </div>
    </section>
  );
}
