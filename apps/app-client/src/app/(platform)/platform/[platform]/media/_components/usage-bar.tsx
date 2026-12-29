"use client";

import { useTranslations } from "next-intl";
import { cn } from "cn";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { useMediaUsage } from "../_hooks/use-platform-media";
import { formatBytes } from "@academyos/frontend-shared/lib/utils/format";

export function UsageBar() {
  const t = useTranslations("media");
  const usage = useMediaUsage();

  if (usage.isPending) return <Skeleton className="h-9 w-52 rounded-lg" />;
  if (usage.isError || !usage.data) return null;

  const { usedBytes, quotaBytes, files } = usage.data;
  const ratio = quotaBytes ? Math.min(usedBytes / quotaBytes, 1) : 0;
  const percent = Math.round(ratio * 100);
  const nearLimit = ratio >= 0.85;

  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="text-muted-foreground">
        <span data-num>{files}</span> {t("usageFilesUnit")}
      </span>

      {quotaBytes !== null && (
      <span
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t("usageTitle")}
        className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"
      >
        <span
          style={{ inlineSize: `${Math.max(percent, 2)}%` }}
          className={cn(
            "block h-full rounded-full transition-[inline-size] duration-700 ease-out",
            nearLimit ? "bg-warning" : "bg-primary",
          )}
        />
      </span>
      )}

      <span className={cn(nearLimit ? "text-warning" : "text-muted-foreground")}>
        <span data-num>{formatBytes(usedBytes)}</span> /{" "}
        {quotaBytes === null ? t("usageUnlimited") : <span data-num>{formatBytes(quotaBytes)}</span>}
        {nearLimit && ` — ${t("usageNearLimit")}`}
      </span>
    </div>
  );
}
