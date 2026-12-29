"use client";

import { useId, useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconTrendingUp } from "@easy-edu/icons";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { GRID_STEPS, axisStep, axisTicks } from "@/lib/utils/axis-step";
import { formatBytes, splitBytes } from "@/lib/utils/format-bytes";

type Row = { day: string; total: number };

export function StorageGrowthChart({ days, bytes }: { days: string[]; bytes: number[] }) {
  const t = useTranslations("mediaLibrary");
  const format = useFormatter();
  const gradient = useId();

  const rows = useMemo(
    () =>
      days.reduce<Row[]>((list, day, index) => {
        const before = list.length ? list[list.length - 1].total : 0;
        return [...list, { day, total: before + (bytes[index] ?? 0) }];
      }, []),
    [days, bytes],
  );

  const number = (value: number) => format.number(value);
  const label = (day: string) => format.dateTime(new Date(`${day}T12:00:00`), { month: "long", day: "numeric" });

  const peak = splitBytes(rows.at(-1)?.total ?? 0);
  const divisor = 1024 ** ["B", "KB", "MB", "GB", "TB"].indexOf(peak.unit);
  const step = axisStep(peak.amount, 0.1);

  return (
    <section className="flex h-full flex-col rounded-2xl border bg-card">
      <h2 className="flex items-center gap-2.5 border-b px-5 py-4 text-base font-semibold">
        <IconTrendingUp className="size-5 shrink-0 text-primary" aria-hidden="true" />
        {t("growth.title")}
      </h2>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-sm text-muted-foreground">{t("growth.hint")}</p>

        <div className="mt-4 min-h-72 flex-1" dir="ltr" role="img" aria-label={t("growth.title")}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 4 }} accessibilityLayer>
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--series-4)" stopOpacity={0.24} />
                  <stop offset="100%" stopColor="var(--series-4)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis dataKey="day" tickFormatter={label} tickLine={false} axisLine={false} tickMargin={12} minTickGap={32} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              <YAxis
                orientation="right"
                width={76}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                ticks={axisTicks(step).map((value) => value * divisor)}
                domain={[0, step * GRID_STEPS * divisor]}
                tickFormatter={(value: number) => `${format.number(Math.round((value / divisor) * 100) / 100)} ${peak.unit}`}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <Tooltip
                cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4, strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const row = active ? (payload?.[0]?.payload as Row | undefined) : undefined;
                  if (!row) return null;
                  return (
                    <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md" dir="auto">
                      <p className="text-sm font-semibold tabular-nums leading-tight" dir="ltr">
                        {formatBytes(row.total, number)}
                      </p>
                      <p className="text-[0.6875rem] leading-tight text-muted-foreground">{t("growth.until", { date: label(row.day) })}</p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="var(--series-4)"
                strokeWidth={2.5}
                fill={`url(#${gradient})`}
                dot={false}
                activeDot={{ r: 4.5, fill: "var(--series-4)", stroke: "var(--card)", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
