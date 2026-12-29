"use client";

import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconClockHour4, IconEyeOff, IconHourglass } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";

import type { CommunityOwnState } from "../_hooks/use-community";

export function StatusBanner({
  own,
  onAppeal,
  appealing,
  compact,
}: {
  own: CommunityOwnState | null;
  onAppeal?: () => void;
  appealing?: boolean;
  compact?: boolean;
}) {
  const t = useTranslations("community.state");
  if (!own) return null;

  const rows: { tone: "info" | "warning" | "danger" | "muted"; icon: typeof IconClockHour4; title: string; hint?: string; appeal?: boolean }[] = [];
  if (own.status === "pending") rows.push({ tone: "info", icon: IconHourglass, title: t("pending"), hint: t("pendingHint") });
  if (own.status === "review") rows.push({ tone: "info", icon: IconClockHour4, title: t("review"), hint: t("reviewHint") });
  if (own.status === "hidden") rows.push({ tone: "muted", icon: IconEyeOff, title: t("hidden"), hint: t("hiddenHint") });
  if (own.status === "rejected") {
    rows.push({
      tone: "danger",
      icon: IconAlertTriangle,
      title: t("rejected"),
      hint: own.reasonCode ? t(`reason.${own.reasonCode}`) : t("reason.unknown"),
      appeal: own.canAppeal,
    });
  }
  if (own.revision?.state === "pending" || own.revision?.state === "review") {
    rows.push({ tone: "info", icon: IconHourglass, title: t("revisionPending"), hint: t("revisionPendingHint") });
  }
  if (own.revision?.state === "rejected") {
    rows.push({
      tone: "warning",
      icon: IconAlertTriangle,
      title: t("revisionRejected"),
      hint: own.revision.reasonCode ? t(`reason.${own.revision.reasonCode}`) : t("reason.unknown"),
      appeal: own.canAppeal,
    });
  }
  if (!rows.length) return null;

  return (
    <div className="space-y-2">
      {rows.map((row) => {
        const Icon = row.icon;
        return (
          <div
            key={row.title}
            role="status"
            className={cn(
              "flex flex-wrap items-start gap-x-3 gap-y-2 rounded-xl border px-3.5 py-3 text-sm",
              row.tone === "info" && "border-primary/20 bg-primary/[0.05]",
              row.tone === "warning" && "border-warning/25 bg-warning/[0.06]",
              row.tone === "danger" && "border-destructive/25 bg-destructive/[0.05]",
              row.tone === "muted" && "bg-muted/50",
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                "mt-0.5 size-[18px] shrink-0",
                row.tone === "info" && "text-primary",
                row.tone === "warning" && "text-warning",
                row.tone === "danger" && "text-destructive",
                row.tone === "muted" && "text-icon",
              )}
            />
            <div className="min-w-0 flex-1">
              <p className="font-medium">{row.title}</p>
              {row.hint && !compact && <p className="mt-0.5 text-muted-foreground">{row.hint}</p>}
            </div>
            {row.appeal && onAppeal && (
              <Button size="sm" variant="outline" onClick={onAppeal} disabled={appealing}>
                {t("appeal")}
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
