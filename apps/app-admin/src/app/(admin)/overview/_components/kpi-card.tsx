"use client";

import { useId, useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { type TablerIcon, IconArrowDownRight, IconArrowUpRight, IconMinus } from "@easy-edu/icons";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { cn } from "cn";

import { IconBadge } from "@/components/custom/icon-badge";

import { changeRatio } from "./metrics";

export function KpiCard({
  label,
  value,
  unit,
  total,
  previous,
  series,
  icon,
  hint,
}: {
  label: string;
  value: string;
  unit?: string;
  total: number;
  previous?: number;
  series: number[];
  icon: TablerIcon;
  hint?: string;
}) {
  const t = useTranslations("overview");
  const format = useFormatter();
  const ratio = previous === undefined ? 0 : changeRatio(total, previous);

  const direction = ratio === null || ratio > 0 ? "up" : ratio < 0 ? "down" : "flat";
  const Arrow = direction === "up" ? IconArrowUpRight : direction === "down" ? IconArrowDownRight : IconMinus;
  const change =
    ratio === null ? t("change.new") : format.number(Math.abs(ratio), { style: "percent", maximumFractionDigits: Math.abs(ratio) < 0.1 ? 1 : 0 });

  return (
    <div className="flex flex-col rounded-2xl border bg-card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="min-h-10 text-sm text-muted-foreground">{label}</p>
        <IconBadge icon={icon} size="sm" />
      </div>

      <p className="mt-2 flex flex-wrap items-baseline gap-x-1.5 text-2xl font-bold tracking-tight tabular-nums">
        {value}
        {unit && <span className="text-sm font-medium text-muted-foreground">{unit}</span>}
      </p>

      {previous === undefined ? (
        <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
      ) : (
      <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 font-semibold tabular-nums",
            direction === "up" && "text-success",
            direction === "down" && "text-destructive",
          )}
        >
          <Arrow className="size-3.5" aria-hidden="true" />
          <span className="sr-only">{t(`change.${direction}`)}</span>
          {change}
        </span>
        <span>{t("change.versus")}</span>
      </p>
      )}

      <div className="mt-auto">
        <Sparkline values={series} />
      </div>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const gradient = useId();
  const data = useMemo(() => values.map((value, index) => ({ index, value })), [values]);

  return (
    <div className="pointer-events-none mt-3 h-10" dir="ltr" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 3, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.18} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="value" stroke="var(--primary)" strokeWidth={1.5} fill={`url(#${gradient})`} dot={false} activeDot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
