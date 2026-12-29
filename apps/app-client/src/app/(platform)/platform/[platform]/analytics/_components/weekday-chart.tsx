"use client";

import { useMemo } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Point = { day: string; value: number };

const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export function WeekdayChart({
  points,
  formatValue,
}: {
  points: Point[];
  formatValue: (value: number) => string;
}) {
  const t = useTranslations("analytics");
  const format = useFormatter();
  const rtl = useLocale().startsWith("ar");

  const rows = useMemo(() => {
    const totals = new Array<number>(7).fill(0);
    for (const point of points) {
      totals[new Date(`${point.day}T12:00:00`).getDay()] += point.value;
    }
    return WEEK_ORDER.map((weekday) => ({ weekday, value: totals[weekday] }));
  }, [points]);

  const peak = Math.max(...rows.map((row) => row.value));

  const name = (weekday: number, width: "short" | "long") =>
    format.dateTime(new Date(2026, 0, 4 + weekday, 12), { weekday: width });

  if (peak <= 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">{t("weekdayEmpty")}</p>;
  }

  return (
    <div dir="ltr">
      <div className="h-56" role="img" aria-label={t("weekdayTitle")}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 4 }} accessibilityLayer>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
            <XAxis
              dataKey="weekday"
              reversed={rtl}
              tickFormatter={(weekday: number) => name(weekday, "long")}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              interval={0}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <YAxis
              orientation="right"
              width={44}
              tickLine={false}
              axisLine={false}
              tickMargin={6}
              allowDecimals={false}
              tickCount={4}
              tickFormatter={(value: number) => format.number(value, { notation: "compact" })}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: "var(--muted)", fillOpacity: 0.5 }}
              content={({ active, payload }) => {
                const row = active ? (payload?.[0]?.payload as (typeof rows)[number] | undefined) : undefined;
                if (!row) return null;
                return (
                  <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md">
                    <p className="text-sm font-semibold tabular-nums leading-tight">{formatValue(row.value)}</p>
                    <p className="text-[11px] leading-tight text-muted-foreground">{name(row.weekday, "long")}</p>
                  </div>
                );
              }}
            />
            <Bar dataKey="value" fill="var(--primary)" maxBarSize={56} radius={[5, 5, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>{t("weekdayTitle")}</caption>
        <tbody>
          {rows.map((row) => (
            <tr key={row.weekday}>
              <th scope="row">{name(row.weekday, "long")}</th>
              <td>{formatValue(row.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
