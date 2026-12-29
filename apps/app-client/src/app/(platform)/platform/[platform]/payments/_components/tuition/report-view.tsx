"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconArrowDownRight, IconArrowUpRight, IconChartBar, IconFileSpreadsheet } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { DailyChart } from "@/components/common/analytics/daily-chart";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { identityColor } from "@/lib/utils/identity-color";
import { buildXlsx, downloadBlob, hexOf } from "@/lib/utils/xlsx";
import { type ReportFrame, kpiSheet, tableSheet } from "@/lib/utils/xlsx-report";
import { platformHref } from "@/lib/utils/platform-path";

import { type ReportLine, type TuitionReport, useTuitionReport } from "../../_hooks/use-tuition-report";

type Preset = "month" | "lastMonth" | "7" | "30" | "custom";

const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

function presetRange(preset: Preset): { from: string | null; to: string | null } {
  const today = cairoToday();
  if (preset === "month") return { from: null, to: null };
  if (preset === "7") return { from: shift(today, -6), to: today };
  if (preset === "30") return { from: shift(today, -29), to: today };
  const thisMonth = `${today.slice(0, 7)}-01`;
  const last = shift(thisMonth, -1);
  return { from: `${last.slice(0, 7)}-01`, to: last };
}

const rateTone = (rate: number | null) => (rate === null ? "bg-muted-foreground/30" : rate >= 0.85 ? "bg-emerald-500" : rate >= 0.6 ? "bg-amber-500" : "bg-red-500");

export function ReportView() {
  const t = useTranslations("tuition.report");
  const format = useFormatter();
  const money = useMoneyFormat();
  const locale = useLocale();
  const { subdomain, platform } = usePlatform();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [preset, setPreset] = useState<Preset>("month");
  const [custom, setCustom] = useState<{ from: string; to: string }>(() => ({ from: `${cairoToday().slice(0, 7)}-01`, to: cairoToday() }));
  const range = preset === "custom" ? custom : presetRange(preset);
  const report = useTuitionReport(range);
  const data = report.data;
  const currency = data?.currency ?? null;
  const fmt = (minor: number) => money(minor, currency);
  const day = (value: string) => format.dateTime(new Date(`${value}T12:00:00Z`), { day: "numeric", month: "long", timeZone: "UTC" });

  const points = useMemo(() => (data?.daily ?? []).map((row) => ({ day: row.day, value: row.collectedMinor / 100 })), [data]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end gap-3">
        <div className="me-auto space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{data ? t("period", { from: day(data.from), to: day(data.to) }) : t("subtitle")}</p>
        </div>
        <Button
          variant="outline"
          disabled={!data || exporting}
          onClick={async () => {
            if (!data) return;
            setExporting(true);
            setExportError(null);
            try {
              await exportReport(data, { t, format, locale, platformName: platform.name, primary: hexOf(identityColor()) });
            } catch {
              setExportError(t("excel.failed"));
            } finally {
              setExporting(false);
            }
          }}
        >
          {exporting ? <Spinner data-icon="inline-start" /> : <IconFileSpreadsheet data-icon="inline-start" className="text-emerald-600" />}
          {t("export")}
        </Button>
      </header>

      {exportError ? (
        <Alert variant="destructive">
          <AlertDescription>{exportError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border bg-muted/40 p-0.5" role="radiogroup" aria-label={t("periodLabel")}>
          {(["month", "lastMonth", "7", "30", "custom"] as Preset[]).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={preset === value}
              onClick={() => setPreset(value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs whitespace-nowrap transition-colors",
                preset === value ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`presets.${value}`)}
            </button>
          ))}
        </div>
        {preset === "custom" ? (
          <div className="flex items-center gap-2 text-sm">
            <Input type="date" value={custom.from} max={custom.to} onChange={(event) => setCustom((c) => ({ ...c, from: event.target.value }))} className="h-8 w-auto" aria-label={t("from")} />
            <span className="text-muted-foreground">{t("to")}</span>
            <Input type="date" value={custom.to} min={custom.from} onChange={(event) => setCustom((c) => ({ ...c, to: event.target.value }))} className="h-8 w-auto" aria-label={t("to")} />
          </div>
        ) : null}
      </div>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Tile label={t("kpi.collected")} loading={!data}>
          <p className="text-2xl font-bold tabular-nums">{fmt(data?.totals.collectedMinor ?? 0)}</p>
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span>{t("kpi.receipts", { count: data?.totals.receipts ?? 0 })}</span>
            {data?.totals.change !== null && data?.totals.change !== undefined ? (
              <span className={cn("inline-flex items-center gap-0.5 font-semibold", data.totals.change >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400")}>
                {data.totals.change >= 0 ? <IconArrowUpRight className="size-3.5" aria-hidden="true" /> : <IconArrowDownRight className="size-3.5" aria-hidden="true" />}
                {t("kpi.change", { value: format.number(Math.abs(data.totals.change), { style: "percent", maximumFractionDigits: 0 }) })}
              </span>
            ) : data ? (
              <span>{t("kpi.noPrevious")}</span>
            ) : null}
          </div>
        </Tile>
        <Tile label={t("kpi.rate")} loading={!data}>
          <p className="text-2xl font-bold tabular-nums">{data?.totals.rate === null || !data ? "—" : format.number(data.totals.rate, { style: "percent", maximumFractionDigits: 0 })}</p>
          <RateBar rate={data?.totals.rate ?? null} />
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {t("kpi.ofExpected", { paid: fmt(data?.totals.paidOfExpectedMinor ?? 0), expected: fmt(data?.totals.expectedMinor ?? 0) })}
          </p>
        </Tile>
        <Tile label={t("kpi.arrears")} loading={!data} tone={data?.totals.arrearsMinor ? "danger" : undefined}>
          <p className="text-2xl font-bold tabular-nums">{fmt(data?.totals.arrearsMinor ?? 0)}</p>
          <p className="text-xs text-muted-foreground">{t("kpi.arrearsStudents", { count: data?.totals.arrearsStudents ?? 0 })}</p>
        </Tile>
        <Tile label={t("kpi.discounts")} loading={!data}>
          <p className="text-2xl font-bold tabular-nums">{fmt(data?.totals.discountMinor ?? 0)}</p>
          <p className="text-xs text-muted-foreground">
            {t("kpi.discountsCount", { count: data?.totals.discounts ?? 0 })}
            {data?.totals.reversed ? ` · ${t("kpi.reversed", { count: data.totals.reversed, amount: fmt(data.totals.reversedMinor) })}` : null}
          </p>
        </Tile>
      </section>

      <Card title={t("daily")} hint={t("dailyHint")}>
        {data ? <DailyChart points={points} formatValue={(value) => fmt(Math.round(value * 100))} className="h-60" /> : <Skeleton className="h-60 rounded-xl" />}
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title={t("byCourse")} hint={t("byCourseHint")}>
          {!data ? (
            <Skeleton className="h-40 rounded-xl" />
          ) : !data.courses.length ? (
            <Empty text={t("empty")} />
          ) : (
            <LineTable rows={data.courses} fmt={fmt} t={t} format={format} />
          )}
        </Card>
        <Card title={t("byCollector")} hint={t("byCollectorHint")}>
          {!data ? (
            <Skeleton className="h-40 rounded-xl" />
          ) : !data.collectors.length ? (
            <Empty text={t("empty")} />
          ) : (
            <ul className="divide-y">
              {data.collectors.map((row) => {
                const share = data.totals.collectedMinor ? row.collectedMinor / data.totals.collectedMinor : 0;
                return (
                  <li key={row.user} className="space-y-1.5 py-2.5">
                    <div className="flex items-baseline gap-2">
                      <span className="min-w-0 flex-1 truncate font-medium">{row.name}</span>
                      <span className="font-semibold tabular-nums">{fmt(row.collectedMinor)}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t("receiptsCount", { count: row.receipts })}
                      {row.reversed ? <span className="text-amber-700 dark:text-amber-400"> · {t("kpi.reversed", { count: row.reversed, amount: fmt(row.reversedMinor) })}</span> : null}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card title={t("byGroup")} hint={t("byGroupHint")}>
        {!data ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : !data.groups.length ? (
          <Empty text={t("empty")} />
        ) : (
          <LineTable rows={data.groups} fmt={fmt} t={t} format={format} withGroup />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title={t("discountsTitle")} hint={t("discountsHint")}>
          {!data ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : !data.discounts.length ? (
            <Empty text={t("noDiscounts")} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b text-xs text-muted-foreground">
                    <th className="py-2 text-start font-medium">{t("cols.student")}</th>
                    <th className="py-2 text-start font-medium">{t("cols.course")}</th>
                    <th className="py-2 text-start font-medium">{t("cols.reason")}</th>
                    <th className="py-2 text-start font-medium">{t("cols.by")}</th>
                    <th className="py-2 text-end font-medium">{t("cols.amount")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {data.discounts.map((row) => (
                    <tr key={row.charge}>
                      <td className="py-2 font-medium">{row.student}</td>
                      <td className="py-2 text-muted-foreground">{[row.course, row.group].filter(Boolean).join(" — ")}</td>
                      <td className="py-2">{row.reason ?? "—"}</td>
                      <td className="py-2 text-muted-foreground">{row.by ?? "—"}</td>
                      <td className="py-2 text-end font-semibold tabular-nums">{fmt(row.amountMinor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
        <Card title={t("arrearsTitle")} hint={t("arrearsHint")}>
          {!data ? (
            <Skeleton className="h-32 rounded-xl" />
          ) : !data.arrears.length ? (
            <Empty text={t("noArrears")} />
          ) : (
            <ul className="divide-y">
              {data.arrears.map((row) => (
                <li key={row.month}>
                  <Link
                    href={`${platformHref(subdomain, "/payments/unpaid")}?month=${row.month}`}
                    className="flex items-center gap-3 py-2.5 text-sm transition-colors hover:text-primary"
                  >
                    <span className="min-w-0 flex-1 font-medium">{format.dateTime(new Date(`${row.month}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })}</span>
                    <span className="text-xs text-muted-foreground">{t("studentsCount", { count: row.students })}</span>
                    <span className="w-24 text-end font-semibold text-red-700 tabular-nums dark:text-red-400">{fmt(row.dueMinor)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Tile({ label, loading, tone, children }: { label: string; loading: boolean; tone?: "danger"; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-4", tone === "danger" && "border-red-500/25 bg-red-500/[0.04]")}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 space-y-1">{loading ? <Skeleton className="h-8 w-28" /> : children}</div>
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card p-4">
      <div className="mb-3 flex items-start gap-2">
        <IconChartBar className="mt-0.5 size-4 shrink-0 text-icon" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="font-semibold">{title}</h2>
          {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{text}</p>;
}

function RateBar({ rate }: { rate: number | null }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <span className={cn("block h-full rounded-full transition-[width]", rateTone(rate))} style={{ width: `${Math.round((rate ?? 0) * 100)}%` }} />
    </div>
  );
}

function LineTable({
  rows,
  fmt,
  t,
  format,
  withGroup,
}: {
  rows: ReportLine[];
  fmt: (minor: number) => string;
  t: ReturnType<typeof useTranslations>;
  format: ReturnType<typeof useFormatter>;
  withGroup?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b text-xs text-muted-foreground">
            <th className="py-2 text-start font-medium">{withGroup ? t("cols.group") : t("cols.course")}</th>
            <th className="py-2 text-end font-medium">{t("cols.collected")}</th>
            <th className="w-48 py-2 ps-4 text-start font-medium">{t("cols.rate")}</th>
            <th className="py-2 text-end font-medium">{t("cols.owing")}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row) => (
            <tr key={`${row.course._id}:${row.group?._id ?? ""}`}>
              <td className="py-2.5">
                <span className="font-medium">{withGroup ? (row.group?.name ?? "—") : row.course.name}</span>
                {withGroup ? <span className="block text-xs text-muted-foreground">{row.course.name}</span> : null}
              </td>
              <td className="py-2.5 text-end font-semibold tabular-nums">{fmt(row.collectedMinor)}</td>
              <td className="py-2.5 ps-4">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <RateBar rate={row.rate} />
                  </div>
                  <span className="w-10 text-end text-xs font-semibold tabular-nums">
                    {row.rate === null ? "—" : format.number(row.rate, { style: "percent", maximumFractionDigits: 0 })}
                  </span>
                </div>
                <span className="text-[11px] text-muted-foreground tabular-nums">{t("cols.ofExpected", { paid: fmt(row.paidMinor), expected: fmt(row.expectedMinor) })}</span>
              </td>
              <td className={cn("py-2.5 text-end tabular-nums", row.owing ? "font-semibold text-red-700 dark:text-red-400" : "text-muted-foreground")}>{row.owing}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function exportReport(
  data: TuitionReport,
  ctx: { t: ReturnType<typeof useTranslations>; format: ReturnType<typeof useFormatter>; locale: string; platformName: string; primary: string },
) {
  const { t, format } = ctx;
  const major = (minor: number) => minor / 100;
  const unit = data.currency ? ` (${data.currency})` : "";
  const long = (value: string) => format.dateTime(new Date(`${value}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const monthName = (value: string) => format.dateTime(new Date(`${value}-15T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" });
  const period = t("period", { from: long(data.from), to: long(data.to) });
  const frame: ReportFrame = {
    rtl: ctx.locale !== "en",
    title: t("title"),
    subtitle: [ctx.platformName, period, t("excel.exportedOn", { date: format.dateTime(new Date(), { dateStyle: "long" }) })].join("   •   "),
    chips: [`${t("csv.period")}: ${period}`, ...(data.currency ? [`${t("excel.currency")}: ${data.currency}`] : [])],
    primary: ctx.primary,
    footer: "&C&P / &N",
    taken: new Set(),
  };
  const empty = t("excel.empty");
  const total = t("excel.total");
  const rateOf = (rows: ReportLine[]) => {
    const expected = rows.reduce((sum, row) => sum + row.expectedMinor, 0);
    return expected ? rows.reduce((sum, row) => sum + row.paidMinor, 0) / expected : null;
  };
  const lineColumns = (withGroup: boolean) => [
    { header: t("cols.course"), width: 30, value: (row: ReportLine) => row.course.name },
    ...(withGroup ? [{ header: t("cols.group"), width: 26, value: (row: ReportLine) => row.group?.name ?? "—" }] : []),
    { header: t("cols.collected") + unit, width: 16, kind: "money" as const, total: "sum" as const, bar: true, value: (row: ReportLine) => major(row.collectedMinor) },
    { header: t("csv.expected") + unit, width: 16, kind: "money" as const, total: "sum" as const, value: (row: ReportLine) => major(row.expectedMinor) },
    { header: t("csv.paid") + unit, width: 18, kind: "money" as const, total: "sum" as const, value: (row: ReportLine) => major(row.paidMinor) },
    { header: t("cols.rate"), width: 14, kind: "pct" as const, bar: true, total: (rows: ReportLine[]) => rateOf(rows), value: (row: ReportLine) => row.rate },
    { header: t("cols.owing"), width: 12, kind: "int" as const, total: "sum" as const, value: (row: ReportLine) => row.owing },
  ];

  const totals = data.totals;
  const sheets = [
    kpiSheet(frame, t("excel.sheets.summary"), [
      { label: t("kpi.collected") + unit, value: major(totals.collectedMinor), kind: "money", note: t("kpi.receipts", { count: totals.receipts }) },
      { label: t("csv.previous") + unit, value: major(totals.previousMinor), kind: "money" },
      { label: t("excel.change"), value: totals.change, kind: "change", note: totals.change === null ? t("kpi.noPrevious") : undefined },
      { label: t("kpi.rate"), value: totals.rate, kind: "pct", note: t("excel.ofExpected", { paid: format.number(major(totals.paidOfExpectedMinor)), expected: format.number(major(totals.expectedMinor)) }) },
      { label: t("csv.expected") + unit, value: major(totals.expectedMinor), kind: "money" },
      { label: t("kpi.arrears") + unit, value: major(totals.arrearsMinor), kind: "money", note: t("kpi.arrearsStudents", { count: totals.arrearsStudents }) },
      { label: t("kpi.discounts") + unit, value: major(totals.discountMinor), kind: "money", note: t("kpi.discountsCount", { count: totals.discounts }) },
      { label: t("csv.reversed") + unit, value: major(totals.reversedMinor), kind: "money", note: t("excel.reversedCount", { count: totals.reversed }) },
    ]),
    tableSheet(frame, t("excel.sheets.courses"), t("excel.headings.courses"), lineColumns(false), data.courses, empty, total),
    tableSheet(frame, t("excel.sheets.groups"), t("excel.headings.groups"), lineColumns(true), data.groups, empty, total),
    tableSheet(
      frame,
      t("excel.sheets.collectors"),
      t("excel.headings.collectors"),
      [
        { header: t("csv.collector"), width: 28, value: (row: TuitionReport["collectors"][number]) => row.name },
        { header: t("cols.collected") + unit, width: 18, kind: "money", total: "sum", bar: true, value: (row) => major(row.collectedMinor) },
        { header: t("csv.receipts"), width: 14, kind: "int", total: "sum", value: (row) => row.receipts },
        { header: t("csv.reversedCount"), width: 14, kind: "int", total: "sum", value: (row) => row.reversed },
        { header: t("csv.reversed") + unit, width: 18, kind: "money", total: "sum", value: (row) => major(row.reversedMinor) },
      ],
      data.collectors,
      empty,
      total,
    ),
    tableSheet(
      frame,
      t("excel.sheets.discounts"),
      t("excel.headings.discounts"),
      [
        { header: t("cols.student"), width: 26, value: (row: TuitionReport["discounts"][number]) => row.student },
        { header: t("csv.code"), width: 12, kind: "muted", value: (row) => row.studentCode ?? "—" },
        { header: t("cols.course"), width: 26, value: (row) => row.course },
        { header: t("cols.group"), width: 24, value: (row) => row.group ?? "—" },
        { header: t("csv.month"), width: 16, kind: "muted", value: (row) => (row.month ? monthName(row.month) : "—") },
        { header: t("cols.amount") + unit, width: 14, kind: "money", total: "sum", value: (row) => major(row.amountMinor) },
        { header: t("cols.reason"), width: 30, value: (row) => row.reason ?? "—" },
        { header: t("cols.by"), width: 20, kind: "muted", value: (row) => row.by ?? "—" },
        { header: t("excel.date"), width: 14, kind: "muted", value: (row) => (row.at ? row.at.slice(0, 10) : "—") },
      ],
      data.discounts,
      empty,
      total,
    ),
    tableSheet(
      frame,
      t("excel.sheets.arrears"),
      t("excel.headings.arrears"),
      [
        { header: t("csv.month"), width: 22, value: (row: TuitionReport["arrears"][number]) => monthName(row.month) },
        { header: t("kpi.arrears") + unit, width: 20, kind: "money", total: "sum", bar: true, value: (row) => major(row.dueMinor) },
        { header: t("csv.students"), width: 14, kind: "int", value: (row) => row.students },
      ],
      data.arrears,
      empty,
      total,
    ),
    tableSheet(
      frame,
      t("excel.sheets.daily"),
      t("excel.headings.daily"),
      [
        { header: t("excel.date"), width: 14, kind: "muted", value: (row: TuitionReport["daily"][number]) => row.day },
        { header: t("excel.weekday"), width: 14, kind: "muted", value: (row) => format.dateTime(new Date(`${row.day}T12:00:00Z`), { weekday: "long", timeZone: "UTC" }) },
        { header: t("kpi.collected") + unit, width: 18, kind: "money", total: "sum", bar: true, value: (row) => major(row.collectedMinor) },
        { header: t("csv.receipts"), width: 14, kind: "int", total: "sum", value: (row) => row.receipts },
      ],
      data.daily,
      empty,
      total,
    ),
  ];
  const blob = await buildXlsx(sheets, { title: t("title") });
  downloadBlob(`${t("title")} — ${data.from} – ${data.to}.xlsx`.replace(/[\\/:*?"<>|]/g, "-"), blob);
}
