"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconClockHour4, IconPhoneCheck, IconTargetArrow, IconTrophy, IconUsers } from "@easy-edu/icons";

import { DataTable, type DataColumn } from "@/components/custom/data-table";
import { DateRangeFilter, lastDays, type DateRange } from "@/components/custom/date-range-filter";
import { ListCard } from "@/components/custom/list-card";
import { StatCard } from "@/components/custom/stat-card";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";

import { useCrmReport, type Funnel, type Report } from "../_hooks/use-crm";
import { CURRENCY, ErrorAlert } from "./shared";

export function ReportView() {
  const t = useTranslations("crm");
  const format = useFormatter();
  const money = useMoneyFormat();
  const [range, setRange] = useState<DateRange>(() => lastDays(30));
  const report = useCrmReport({ from: range.from || null, to: range.to || null });
  const data = report.data;
  const percent = (value: number | null) => (value === null ? "—" : format.number(value, { style: "percent", maximumFractionDigits: 0 }));
  const small = (funnel: Funnel | undefined) => !!data && !!funnel && funnel.contacts < data.minSample;

  const repColumns: DataColumn<Report["reps"][number]>[] = [
    { key: "name", label: t("report.rep"), primary: true, render: (row) => <span className="font-medium">{row.name || "—"}</span> },
    { key: "contacts", label: t("report.contacts"), render: (row) => <span className="tabular-nums">{format.number(row.funnel.contacts)}</span> },
    { key: "speed", label: t("report.firstTouch"), render: (row) => <Minutes value={row.funnel.firstTouchMedianMinutes} /> },
    { key: "sla", label: t("report.slaRate"), render: (row) => <span className="tabular-nums">{percent(row.funnel.slaRate)}</span> },
    { key: "reach", label: t("report.reachRate"), render: (row) => <span className="tabular-nums">{percent(row.funnel.reachRate)}</span> },
    { key: "activities", label: t("report.activities"), render: (row) => <span className="tabular-nums">{format.number(row.activities)}</span> },
    { key: "won", label: t("report.won"), render: (row) => <span className="tabular-nums">{format.number(row.won)}</span> },
    { key: "winRate", label: t("report.winRate"), render: (row) => <span className="tabular-nums">{percent(row.winRate)}</span> },
    { key: "cash", label: t("report.cash"), render: (row) => <span className="tabular-nums">{row.wonCashMinor === null ? "—" : money(row.wonCashMinor, CURRENCY)}</span> },
  ];

  const sourceColumns: DataColumn<Report["bySource"][number]>[] = [
    { key: "source", label: t("col.source"), primary: true, render: (row) => t(`source.${row.source}`) },
    { key: "contacts", label: t("report.contacts"), render: (row) => <span className="tabular-nums">{format.number(row.funnel.contacts)}</span> },
    { key: "speed", label: t("report.firstTouch"), render: (row) => <Minutes value={row.funnel.firstTouchMedianMinutes} /> },
    { key: "reach", label: t("report.reachRate"), render: (row) => <span className="tabular-nums">{percent(row.funnel.reachRate)}</span> },
    {
      key: "paid",
      label: t("report.paidRate"),
      render: (row) => (
        <span className="tabular-nums">
          {percent(row.funnel.paidRate)}
          {small(row.funnel) && row.funnel.contacts > 0 && <span className="ms-1 text-xs text-muted-foreground">{t("report.smallSample")}</span>}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <DateRangeFilter value={range} onChange={setRange} clearable={false} />
      <ErrorAlert error={report.error} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("report.contacts")}
          value={format.number(data?.funnel.contacts ?? 0)}
          hint={data ? t("report.assignedOf", { count: format.number(data.funnel.assigned) }) : undefined}
          icon={IconUsers}
          loading={report.isPending}
        />
        <StatCard
          label={t("report.firstTouch")}
          value={<Minutes value={data?.funnel.firstTouchMedianMinutes ?? null} />}
          hint={data ? t("report.slaHint", { rate: percent(data.funnel.slaRate) }) : undefined}
          icon={IconClockHour4}
          tone={data?.funnel.slaRate !== null && data?.funnel.slaRate !== undefined && data.funnel.slaRate < 0.8 ? "warning" : "default"}
          loading={report.isPending}
        />
        <StatCard
          label={t("report.reachRate")}
          value={percent(data?.funnel.reachRate ?? null)}
          hint={data ? t("report.paidHint", { rate: percent(data.funnel.paidRate) }) : undefined}
          icon={IconPhoneCheck}
          loading={report.isPending}
        />
        <StatCard
          label={t("report.won")}
          value={format.number(data?.deals.won ?? 0)}
          hint={data ? t("report.winRateHint", { rate: percent(data.deals.winRate) }) : undefined}
          icon={IconTrophy}
          loading={report.isPending}
        />
      </div>

      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-3 rounded-2xl border bg-card p-5">
            <h2 className="flex items-center gap-2 font-semibold">
              <IconTargetArrow className="size-5 text-icon" aria-hidden="true" />
              {t("report.revenue")}
            </h2>
            {data.deals.wonCashMinor === null ? (
              <p className="text-sm text-muted-foreground">{t("report.needsBilling")}</p>
            ) : (
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <Metric label={t("report.cash")} value={money(data.deals.wonCashMinor, CURRENCY)} />
                <Metric label={t("attribution.sourced")} value={money(data.deals.sourcedCashMinor ?? 0, CURRENCY)} />
                <Metric label={t("attribution.influenced")} value={money(data.deals.influencedCashMinor ?? 0, CURRENCY)} />
              </dl>
            )}
            <dl className="grid grid-cols-3 gap-3 border-t pt-3 text-sm">
              <Metric label={t("pipeline.open")} value={format.number(data.deals.openCount)} />
              <Metric label={t("pipeline.total")} value={money(data.deals.openAmountMinor, CURRENCY)} />
              <Metric label={t("pipeline.weighted")} value={money(data.deals.openWeightedMinor, CURRENCY)} />
            </dl>
          </section>

          <section className="space-y-3 rounded-2xl border bg-card p-5">
            <h2 className="font-semibold">{t("report.lostReasons")}</h2>
            {data.deals.lostByReason.length ? (
              <ul className="space-y-2">
                {data.deals.lostByReason
                  .slice()
                  .sort((a, b) => b.count - a.count)
                  .map((row) => (
                    <li key={row.reason} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{t(`lostReason.${row.reason}`)}</span>
                        <span className="tabular-nums text-muted-foreground">{format.number(row.count)}</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-muted">
                        <div className="h-1.5 rounded-full bg-destructive/70" style={{ width: `${(row.count / Math.max(1, data.deals.lost)) * 100}%` }} />
                      </div>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t("report.noLost")}</p>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-sm text-muted-foreground">
              {data.activities
                .filter((row) => row.count)
                .map((row) => (
                  <span key={row.kind}>
                    {t(`activityKind.${row.kind}`)}: <span className="tabular-nums text-foreground">{format.number(row.count)}</span>
                  </span>
                ))}
            </div>
          </section>
        </div>
      )}

      {data && data.reps.length > 1 && (
        <ListCard>
          <DataTable columns={repColumns} data={data.reps} rowKey={(row) => row.userId} caption={t("report.byRep")} isLoading={false} />
        </ListCard>
      )}
      {data && (
        <ListCard>
          <DataTable columns={sourceColumns} data={data.bySource.filter((row) => row.funnel.contacts)} rowKey={(row) => row.source} caption={t("report.bySource")} isLoading={false} />
        </ListCard>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function Minutes({ value }: { value: number | null }) {
  const t = useTranslations("crm");
  const format = useFormatter();
  if (value === null) return <>—</>;
  if (value < 60) return <>{t("minutes", { count: format.number(Math.round(value)) })}</>;
  return <>{t("hours", { count: format.number(Math.round((value / 60) * 10) / 10) })}</>;
}
