"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconAlertTriangle, IconClockHour4 } from "@easy-edu/icons";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { useMoneyFormat } from "@academyos/frontend-shared/hooks/core/use-money-format";
import { platformHref } from "@/lib/utils/platform-path";
import type { EnumKey, TuitionFlagState as TuitionFlagStateEnum } from "@academyos/enums";

export type TuitionFlagState = EnumKey<typeof TuitionFlagStateEnum>;
export type TuitionFlag = { state: TuitionFlagState; dueMinor: number; months: string[] };

const TONE: Record<TuitionFlagState, string> = {
  UNPAID: "border-red-500/25 bg-red-500/[0.07] text-red-700 hover:bg-red-500/[0.12] dark:text-red-300",
  PARTIAL: "border-amber-500/30 bg-amber-500/[0.08] text-amber-800 hover:bg-amber-500/[0.14] dark:text-amber-300",
  DECISION: "border-primary/20 bg-primary/[0.05] text-primary hover:bg-primary/[0.1]",
};

export function TuitionFlagPill({ flag, currency, student, className }: { flag: TuitionFlag; currency: string | null; student: string; className?: string }) {
  const t = useTranslations("tuition.flag");
  const format = useFormatter();
  const money = useMoneyFormat();
  const { subdomain, can } = usePlatform();
  const months = flag.months.map((month) => format.dateTime(new Date(`${month}-15T12:00:00Z`), { month: "long", timeZone: "UTC" })).join("، ");
  const Icon = flag.state === "DECISION" ? IconClockHour4 : IconAlertTriangle;
  const label = flag.state === "DECISION" ? t("DECISION") : t(flag.state, { amount: money(flag.dueMinor, currency) });
  const body = (
    <>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </>
  );
  const classes = cn(
    "inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums transition-colors",
    TONE[flag.state],
    className,
  );
  const title = months ? t("months", { months }) : undefined;
  return can("PLATFORM_TUITION_COLLECT") ? (
    <Link href={`${platformHref(subdomain, "/payments/reception")}?student=${student}`} className={classes} title={title}>
      {body}
    </Link>
  ) : (
    <span className={classes} title={title}>
      {body}
    </span>
  );
}
