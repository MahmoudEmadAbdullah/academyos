"use client";

import { useId, useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconTrendingUp } from "@easy-edu/icons";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "cn";

import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { GRID_STEPS, axisStep, axisTicks } from "@/lib/utils/axis-step";

import type { OverviewMetric } from "../_hooks/use-admin-overview";
import { METRICS, OVERVIEW_CURRENCY } from "./metrics";

type Row = { day: string } & Record<string, number | string>;

const DEFAULT_VISIBLE = 2;

export function TrendChart({
  days,
  metrics,
}: {
  days: string[];
  metrics: OverviewMetric[];
}) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const money = useMoneyFormat();
  const gradient = useId();

  const series = useMemo(
    () =>
      METRICS.flatMap((meta) => {
        const metric = metrics.find((item) => item.key === meta.key);
        return metric ? [{ ...meta, unit: metric.unit }] : [];
      }),
    [metrics],
  );
  const counts = series.filter((item) => item.unit === "count");

  const [picked, setPicked] = useState<string[] | null>(null);
  const fallback = counts.length
    ? counts.slice(0, DEFAULT_VISIBLE).map((item) => item.key)
    : series.slice(0, 1).map((item) => item.key);
  const active = (picked ?? fallback).filter((key) =>
    series.some((item) => item.key === key),
  );
  const shown = series.filter((item) =>
    (active.length ? active : fallback).includes(item.key),
  );
  const moneyMode = shown.some((item) => item.unit === "money");

  const toggle = (key: string, unit: OverviewMetric["unit"]) => {
    const current = shown.map((item) => item.key);
    if (unit === "money") return setPicked([key]);
    const kept = current.filter(
      (item) => series.find((entry) => entry.key === item)?.unit === "count",
    );
    if (!kept.includes(key)) return setPicked([...kept, key]);
    if (kept.length > 1) setPicked(kept.filter((item) => item !== key));
  };

  const rows: Row[] = useMemo(
    () =>
      days.map((day, index) => {
        const row: Row = { day };
        for (const metric of metrics)
          row[metric.key] = metric.series[index] ?? 0;
        return row;
      }),
    [days, metrics],
  );

  const peak = Math.max(
    0,
    ...rows.flatMap((row) => shown.map((item) => Number(row[item.key]))),
  );
  const step = axisStep(peak, moneyMode ? 100 : 1);
  const ticks = axisTicks(step);

  const tick = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
  const label = (day: string) =>
    format.dateTime(new Date(`${day}T12:00:00`), {
      month: "long",
      day: "numeric",
    });
  const show = (value: number) =>
    moneyMode ? money(value, OVERVIEW_CURRENCY) : format.number(value);

  return (
    <section className="flex h-full flex-col rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconTrendingUp
          className="size-5 shrink-0 text-primary"
          aria-hidden="true"
        />
        {t("trend.title")}
      </h2>

      <div className="flex flex-1 flex-col p-5">
        <div
          className="flex flex-wrap gap-2.5"
          role="group"
          aria-label={t("trend.series")}
        >
          {series.map((item) => {
            const on = shown.some((entry) => entry.key === item.key);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(item.key, item.unit)}
                style={
                  on
                    ? {
                        background: item.color,
                        borderColor: item.color,
                        color: item.onColor,
                      }
                    : undefined
                }
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[13px] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  on
                    ? "font-semibold shadow-sm"
                    : "bg-card text-foreground/80 hover:bg-muted/60",
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: on ? "currentColor" : item.color }}
                  aria-hidden="true"
                />
                {t(`metric.${item.key}`)}
              </button>
            );
          })}
        </div>

        <div className="mt-6 min-h-80 flex-1" dir="ltr">
          <div
            className="h-full min-h-80"
            role="img"
            aria-label={t("trend.title")}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={rows}
                margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                accessibilityLayer
              >
                <defs>
                  {shown.map((item) => (
                    <linearGradient
                      key={item.key}
                      id={`${gradient}-${item.key}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={item.color}
                        stopOpacity={0.22}
                      />
                      <stop
                        offset="100%"
                        stopColor={item.color}
                        stopOpacity={0}
                      />
                    </linearGradient>
                  ))}
                </defs>

                <CartesianGrid
                  vertical={false}
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="day"
                  tickFormatter={tick}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={12}
                  minTickGap={24}
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <YAxis
                  width={44}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  ticks={ticks}
                  domain={[0, step * GRID_STEPS]}
                  tickFormatter={(value: number) =>
                    format.number(moneyMode ? value / 100 : value, {
                      notation: "compact",
                    })
                  }
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Tooltip
                  cursor={{
                    stroke: "var(--muted-foreground)",
                    strokeOpacity: 0.4,
                    strokeWidth: 1,
                  }}
                  content={({ active: hovering, payload }) => {
                    const row = hovering
                      ? (payload?.[0]?.payload as Row | undefined)
                      : undefined;
                    if (!row) return null;
                    return (
                      <div
                        className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md"
                        dir="auto"
                      >
                        <p className="mb-1.5 text-[11px] text-muted-foreground">
                          {label(row.day)}
                        </p>
                        <ul className="space-y-1">
                          {shown.map((item) => (
                            <li
                              key={item.key}
                              className="flex items-center gap-2 text-xs"
                            >
                              <span
                                className="size-2 shrink-0 rounded-full"
                                style={{ background: item.color }}
                                aria-hidden="true"
                              />
                              <span className="text-muted-foreground">
                                {t(`metric.${item.key}`)}
                              </span>
                              <span className="ms-auto ps-3 font-semibold tabular-nums">
                                {show(Number(row[item.key]))}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  }}
                />
                {shown.map((item) => (
                  <Area
                    key={item.key}
                    type="monotone"
                    dataKey={item.key}
                    stroke={item.color}
                    strokeWidth={2.5}
                    fill={`url(#${gradient}-${item.key})`}
                    dot={false}
                    activeDot={{
                      r: 4.5,
                      fill: item.color,
                      stroke: "var(--card)",
                      strokeWidth: 2,
                    }}
                    isAnimationActive={false}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="sr-only">
            <table dir="auto">
              <caption>{t("trend.title")}</caption>
              <thead>
                <tr>
                  <th scope="col">{t("trend.day")}</th>
                  {shown.map((item) => (
                    <th key={item.key} scope="col">
                      {t(`metric.${item.key}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.day}>
                    <th scope="row">{label(row.day)}</th>
                    {shown.map((item) => (
                      <td key={item.key}>{show(Number(row[item.key]))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
