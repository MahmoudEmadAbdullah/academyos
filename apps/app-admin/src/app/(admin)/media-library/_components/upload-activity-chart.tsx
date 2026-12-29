"use client";

import { useId, useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconActivity } from "@easy-edu/icons";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "cn";

import { GRID_STEPS, axisStep, axisTicks } from "@/lib/utils/axis-step";
import { formatBytes, splitBytes } from "@/lib/utils/format-bytes";

const SERIES = [
  { key: "files", color: "var(--series-1)", onColor: "#fff" },
  { key: "bytes", color: "var(--series-4)", onColor: "#fff" },
] as const;
type SeriesKey = (typeof SERIES)[number]["key"];
type Row = { day: string; files: number; bytes: number };

export function UploadActivityChart({ days, files, bytes }: { days: string[]; files: number[]; bytes: number[] }) {
  const t = useTranslations("mediaLibrary");
  const format = useFormatter();
  const gradient = useId();
  const [hidden, setHidden] = useState<SeriesKey[]>([]);

  const rows: Row[] = useMemo(() => days.map((day, index) => ({ day, files: files[index] ?? 0, bytes: bytes[index] ?? 0 })), [days, files, bytes]);
  const shown = (key: SeriesKey) => !hidden.includes(key);
  const toggle = (key: SeriesKey) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : current.length < SERIES.length - 1 ? [...current, key] : current));

  const number = (value: number) => format.number(value);
  const label = (day: string) => format.dateTime(new Date(`${day}T12:00:00`), { month: "long", day: "numeric" });
  const show = (key: SeriesKey, value: number) => (key === "bytes" ? formatBytes(value, number) : number(value));

  const peak = splitBytes(Math.max(0, ...bytes));
  const divisor = 1024 ** ["B", "KB", "MB", "GB", "TB"].indexOf(peak.unit);

  const bytesStep = axisStep(peak.amount, 0.1);
  const filesStep = axisStep(Math.max(0, ...files), 1);

  return (
    <section className="flex flex-col rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="flex items-center gap-2.5 text-base font-semibold">
          <IconActivity className="size-5 shrink-0 text-primary" aria-hidden="true" />
          {t("activity.title")}
        </h2>
        <div className="flex flex-wrap gap-2.5" role="group" aria-label={t("activity.series")}>
          {SERIES.map((item) => {
            const on = shown(item.key);
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(item.key)}
                style={on ? { background: item.color, borderColor: item.color, color: item.onColor } : undefined}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-[0.8125rem] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  on ? "font-semibold shadow-sm" : "bg-card text-foreground/80 hover:bg-muted/60",
                )}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: on ? "currentColor" : item.color }} aria-hidden="true" />
                {t(`activity.${item.key}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5" dir="ltr">
        <div className="h-96" role="img" aria-label={t("activity.title")}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer>
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--series-1)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--series-1)" stopOpacity={0.55} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
              <XAxis dataKey="day" tickFormatter={label} tickLine={false} axisLine={false} tickMargin={12} minTickGap={32} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
              {shown("bytes") && (
                <YAxis
                  yAxisId="bytes"
                  width={76}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  ticks={axisTicks(bytesStep).map((value) => value * divisor)}
                  domain={[0, bytesStep * GRID_STEPS * divisor]}
                  tickFormatter={(value: number) => `${format.number(Math.round((value / divisor) * 100) / 100)}\u00A0${peak.unit}`}
                  tick={{ fill: "var(--series-4)", fontSize: 11 }}
                />
              )}
              {shown("files") && (
                <YAxis
                  yAxisId="files"
                  orientation="right"
                  width={48}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  ticks={axisTicks(filesStep)}
                  domain={[0, filesStep * GRID_STEPS]}
                  tickFormatter={(value: number) => format.number(value, { notation: "compact" })}
                  tick={{ fill: "var(--series-1)", fontSize: 11 }}
                />
              )}

              <Tooltip
                cursor={{ fill: "var(--muted)", fillOpacity: 0.5 }}
                content={({ active, payload }) => {
                  const row = active ? (payload?.[0]?.payload as Row | undefined) : undefined;
                  if (!row) return null;
                  return (
                    <div className="min-w-40 rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md" dir="auto">
                      <p className="mb-1.5 text-[0.6875rem] text-muted-foreground">{label(row.day)}</p>
                      <ul className="space-y-1">
                        {SERIES.filter((item) => shown(item.key)).map((item) => (
                          <li key={item.key} className="flex items-center gap-2 text-xs">
                            <span className="size-2 shrink-0 rounded-full" style={{ background: item.color }} aria-hidden="true" />
                            <span className="text-muted-foreground">{t(`activity.${item.key}`)}</span>
                            <span className="ms-auto ps-3 font-semibold tabular-nums" dir="ltr">
                              {show(item.key, row[item.key])}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                }}
              />

              {shown("files") && <Bar yAxisId="files" dataKey="files" fill={`url(#${gradient})`} radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false} />}
              {shown("bytes") && (
                <Line
                  yAxisId="bytes"
                  type="monotone"
                  dataKey="bytes"
                  stroke="var(--series-4)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4.5, fill: "var(--series-4)", stroke: "var(--card)", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="sr-only">
          <table dir="auto">
            <caption>{t("activity.title")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("activity.day")}</th>
                <th scope="col">{t("activity.files")}</th>
                <th scope="col">{t("activity.bytes")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.day}>
                  <th scope="row">{label(row.day)}</th>
                  <td>{number(row.files)}</td>
                  <td>{formatBytes(row.bytes, number)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
