"use client";

import { cn } from "cn";
import { useTranslations } from "next-intl";

import { ANALYTICS_PERIODS, type AnalyticsPeriod } from "../_hooks/use-platform-analytics";

export function PeriodPicker({
  value,
  onChange,
  className,
}: {
  value: AnalyticsPeriod;
  onChange: (value: AnalyticsPeriod) => void;
  className?: string;
}) {
  const t = useTranslations("analytics");

  return (
    <div className={cn("flex w-full rounded-lg bg-muted p-0.5 sm:w-fit", className)} role="tablist" aria-label={t("periodLabel")}>
      {ANALYTICS_PERIODS.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={value === option}
          onClick={() => onChange(option)}
          className={cn(
            "flex-1 whitespace-nowrap rounded-[7px] px-3 py-1.5 text-sm font-medium transition-colors sm:flex-none",
            value === option ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t(`period.${option}`)}
        </button>
      ))}
    </div>
  );
}
