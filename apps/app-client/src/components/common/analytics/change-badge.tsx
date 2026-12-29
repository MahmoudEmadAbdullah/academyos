"use client";

import { IconTrendingDown, IconTrendingUp } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

export function ChangeBadge({
  change,
  hasValue,
  className,
}: {
  change: number | null;
  hasValue: boolean;
  className?: string;
}) {
  const t = useTranslations("analytics");
  const format = useFormatter();

  if (change === null) {
    return hasValue ? (
      <span className={cn("text-xs text-muted-foreground", className)}>{t("changeNew")}</span>
    ) : null;
  }

  if (change === 0) {
    return <span className={cn("text-xs text-muted-foreground", className)}>{t("changeFlat")}</span>;
  }

  const up = change > 0;
  const Icon = up ? IconTrendingUp : IconTrendingDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium tabular-nums",
        up ? "text-success" : "text-destructive",
        className,
      )}
    >
      <Icon className="size-3.5" />
      {format.number(Math.abs(change) / 100, { style: "percent" })}
    </span>
  );
}
