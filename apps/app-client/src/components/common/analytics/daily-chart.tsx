"use client";

import { useId, useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const MAX_POINTS = 92;

type Point = { day: string; value: number };
type Row = Point & { until: string };

export function DailyChart({
  points,
  formatValue,
  className = "h-64",
}: {
  points: Point[];
  formatValue: (value: number) => string;
  className?: string;
}) {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const gradient = useId();

  const rows: Row[] = useMemo(() => {
    if (points.length <= MAX_POINTS) return points.map((point) => ({ ...point, until: point.day }));

    const weeks: Row[] = [];
    for (let index = 0; index < points.length; index += 7) {
      const slice = points.slice(index, index + 7);
      weeks.push({
        day: slice[0].day,
        until: slice[slice.length - 1].day,
        value: slice.reduce((sum, point) => sum + point.value, 0),
      });
    }
    return weeks;
  }, [points]);

  const label = (day: string) =>
    format.dateTime(new Date(`${day}T12:00:00`), { month: "short", day: "numeric" });
  const range = (row: Row) => (row.until === row.day ? label(row.day) : `${label(row.day)} – ${label(row.until)}`);

  if (!rows.length) return null;

  return (
    <div dir="ltr">
      {rows.length !== points.length && (
        <p className="mb-1 text-end text-xs text-muted-foreground">{t("weekly")}</p>
      )}

      <div className={className} role="img" aria-label={t("chartLabel")}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>

            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />

            <XAxis
              dataKey="until"
              tickFormatter={label}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={28}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <YAxis
              orientation="right"
              width={44}
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              allowDecimals={false}
              tickCount={5}
              tickFormatter={(value: number) => format.number(value, { notation: "compact" })}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />

            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.4, strokeWidth: 1 }}
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as Row | undefined) : undefined;
                if (!row) return null;
                return (
                  <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md">
                    <p className="text-sm font-semibold tabular-nums leading-tight">{formatValue(row.value)}</p>
                    <p className="text-[11px] leading-tight text-muted-foreground">{range(row)}</p>
                  </div>
                );
              }}
            />

            <Area
              type="monotone"
              dataKey="value"
              stroke="var(--primary)"
              strokeWidth={2}
              fill={`url(#${gradient})`}
              activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="sr-only">
        <table>
          <caption>{t("chartLabel")}</caption>
          <tbody>
            {rows.map((row) => (
              <tr key={row.day}>
                <th scope="row">{range(row)}</th>
                <td>{formatValue(row.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Sparkline({ values, active }: { values: number[]; active: boolean }) {
  const gradient = useId();
  const data = useMemo(() => values.map((value, index) => ({ index, value })), [values]);
  const color = active ? "var(--primary)" : "var(--muted-foreground)";

  return (
    <div className="pointer-events-none h-9" dir="ltr" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 3, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.18} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={1.5}
            strokeOpacity={active ? 1 : 0.6}
            fill={`url(#${gradient})`}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
