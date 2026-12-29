"use client";

import { useTranslations } from "next-intl";
import { IconCheck, IconMinus, IconX } from "@easy-edu/icons";
import { cn } from "cn";

export type MarkState = "present" | "late" | "absent" | "excused" | "unmarked" | "pending" | "not_started" | "cancelled";

export function AttendanceMark({ state, lateMinutes = 0, size = "md", withLabel = false }: { state: MarkState; lateMinutes?: number; size?: "sm" | "md"; withLabel?: boolean }) {
  const t = useTranslations("attendance");
  const icon = size === "sm" ? "size-4" : "size-5";
  const label = t(`state.${state}`);
  const late = state === "late" && lateMinutes ? t("lateBy", { minutes: lateMinutes }) : null;
  return (
    <span className="inline-flex items-center gap-1" title={late ? `${label} · ${late}` : label}>
      {state === "present" ? (
        <IconCheck className={cn(icon, "text-emerald-600 dark:text-emerald-400")} stroke={3} aria-label={label} />
      ) : state === "late" ? (
        <IconCheck className={cn(icon, "text-amber-500")} stroke={3} aria-label={label} />
      ) : state === "absent" ? (
        <IconX className={cn(icon, "text-red-600 dark:text-red-400")} stroke={3} aria-label={label} />
      ) : state === "excused" ? (
        <span className="rounded-md bg-sky-500/12 px-1.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">{t("mark.excused")}</span>
      ) : (
        <IconMinus className={cn(icon, "text-muted-foreground/50")} aria-label={label} />
      )}
      {withLabel ? <span className="text-xs text-muted-foreground">{late ?? label}</span> : late && size === "md" ? <span className="text-[11px] font-medium text-amber-600 tabular-nums">{lateMinutes}′</span> : null}
    </span>
  );
}
