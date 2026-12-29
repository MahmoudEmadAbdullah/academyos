"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconChartBar } from "@easy-edu/icons";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { GRID_STEPS, axisStep, axisTicks } from "@/lib/utils/axis-step";

const SERIES = [
  { key: "prompt", color: "var(--series-1)" },
  { key: "completion", color: "var(--series-2)" },
] as const;

export function TokenUsageChart({ days, prompt, completion }: { days: string[]; prompt: number[]; completion: number[] }) {
  const t = useTranslations("atlas.chart");
  const format = useFormatter();

  const rows = useMemo(() => days.map((day, index) => ({ day, prompt: prompt[index] ?? 0, completion: completion[index] ?? 0 })), [days, prompt, completion]);
  const compact = (value: number) => format.number(value, { notation: "compact", maximumFractionDigits: 1 });
  const label = (day: string, long = false) => format.dateTime(new Date(`${day}T12:00:00`), { month: long ? "long" : "short", day: "numeric" });
  const step = axisStep(Math.max(0, ...rows.map((row) => row.prompt + row.completion)), 1000);

  return (
    <section className="flex h-full flex-col rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <IconChartBar className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {t("title")}
        </h2>
        <ul className="flex items-center gap-4 text-xs text-muted-foreground">
          {SERIES.map((series) => (
            <li key={series.key} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: series.color }} aria-hidden="true" />
              {t(series.key)}
            </li>
          ))}
        </ul>
      </div>

      <div className="min-h-80 flex-1 p-5" dir="ltr" role="img" aria-label={t("title")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: 4 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="day" tickFormatter={(day: string) => label(day)} tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              domain={[0, step * GRID_STEPS]}
              ticks={axisTicks(step)}
              tickFormatter={(value: number) => compact(value)}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined;
                if (!row) return null;
                return (
                  <div className="space-y-1 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md" dir="auto">
                    <p className="text-xs font-medium">{label(row.day, true)}</p>
                    <p className="text-sm font-semibold tabular-nums">{format.number(row.prompt + row.completion)}</p>
                    {SERIES.map((series) => (
                      <p key={series.key} className="flex items-center justify-between gap-4 text-[0.6875rem] text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <span className="size-2 rounded-sm" style={{ background: series.color }} aria-hidden="true" />
                          {t(series.key)}
                        </span>
                        <span className="tabular-nums">{format.number(row[series.key])}</span>
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            <Bar dataKey="prompt" stackId="tokens" fill="var(--series-1)" maxBarSize={44} isAnimationActive={false} />
            <Bar dataKey="completion" stackId="tokens" fill="var(--series-2)" radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>{t("title")}</caption>
          <thead>
            <tr>
              <th>{t("day")}</th>
              <th>{t("prompt")}</th>
              <th>{t("completion")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.day}>
                <td>{label(row.day, true)}</td>
                <td>{format.number(row.prompt)}</td>
                <td>{format.number(row.completion)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
