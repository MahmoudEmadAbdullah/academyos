"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";
import {
  type TablerIcon,
  IconBrandWhatsapp,
  IconCalendarDue,
  IconCircleCheck,
  IconHourglassEmpty,
  IconMail,
  IconMailCheck,
  IconMoodSmile,
  IconPlayerPause,
  IconUsers,
} from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { whatsappHref } from "@/lib/utils/whatsapp";

import {
  AT_RISK_PAGE_SIZE,
  type AtRiskStudent,
  type RiskReason,
  useAtRiskStudents,
  useNudgeStudents,
} from "../../_hooks/use-at-risk-students";

const DAY_MS = 86_400_000;

const REASON_STYLE: Record<RiskReason, { icon: TablerIcon; tone: string }> = {
  NEVER_STARTED: { icon: IconHourglassEmpty, tone: "bg-muted text-muted-foreground" },
  INACTIVE: { icon: IconPlayerPause, tone: "bg-warning/12 text-warning" },
  EXPIRING: { icon: IconCalendarDue, tone: "bg-primary/10 text-primary" },
};

export function AtRiskView() {
  const t = useTranslations("atRisk");
  const { can } = usePlatform();
  const canNudge = can("PLATFORM_STUDENTS_WRITE");
  const [reason, setReason] = useState<RiskReason | null>(null);
  const [page, setPage] = useState(1);
  const now = useNow({ updateInterval: 60_000 }).getTime();

  const { data, isPending, isError, isPlaceholderData, refetch } = useAtRiskStudents(reason, page);
  const nudge = useNudgeStudents();

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border py-12 text-center">
        <p className="text-sm text-muted-foreground">{t("loadError")}</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          {t("retry")}
        </Button>
      </div>
    );
  }

  if (isPending || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  const { summary, students, pagination, cooldownDays } = data;
  const nudgeable = (student: AtRiskStudent) =>
    Boolean(student.contact.email) &&
    (!student.lastNudgeAt || now - new Date(student.lastNudgeAt).getTime() >= cooldownDays * DAY_MS);
  const targets = students.filter(nudgeable).map((student) => student.platformAccount);

  const filters: { key: RiskReason | null; label: string; hint: string; icon: TablerIcon; value: number }[] = [
    { key: null, label: t("filter.all"), hint: t("filterHint.all", { high: summary.high }), icon: IconUsers, value: summary.total },
    { key: "INACTIVE", label: t("filter.INACTIVE"), hint: t("filterHint.INACTIVE"), icon: IconPlayerPause, value: summary.inactive },
    { key: "NEVER_STARTED", label: t("filter.NEVER_STARTED"), hint: t("filterHint.NEVER_STARTED"), icon: IconHourglassEmpty, value: summary.neverStarted },
    { key: "EXPIRING", label: t("filter.EXPIRING"), hint: t("filterHint.EXPIRING"), icon: IconCalendarDue, value: summary.expiring },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" role="tablist" aria-label={t("filterLabel")}>
        {filters.map(({ key, label, hint, icon: Icon, value }) => {
          const selected = reason === key;
          return (
            <button
              key={key ?? "all"}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setReason(key);
                setPage(1);
                nudge.reset();
              }}
              className={cn(
                "rounded-2xl border bg-card p-4 text-start shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
                selected && "border-primary ring-1 ring-primary",
              )}
            >
              <span className="flex items-center gap-2">
                <Icon className={cn("size-6 shrink-0 transition-colors", selected ? "text-primary" : "text-icon")} aria-hidden="true" />
                <span className="min-w-0 truncate text-sm text-muted-foreground">{label}</span>
              </span>
              <span className="mt-3 block text-[1.7rem] font-semibold tabular-nums leading-[1.4] tracking-tight">{value}</span>
              <span className="mt-1 block truncate text-xs text-muted-foreground">{hint}</span>
            </button>
          );
        })}
      </div>

      {summary.total === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-16 text-center">
          <IconMoodSmile className="size-9 text-icon" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-medium">{t("emptyTitle")}</p>
            <p className="max-w-md text-sm text-muted-foreground">{t("emptyHint")}</p>
          </div>
        </div>
      ) : (
        <section className={cn("space-y-3 transition-opacity", isPlaceholderData && "opacity-60")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t("orderHint", { days: cooldownDays })}</p>
            {canNudge && (
              <Button
                variant="outline"
                disabled={!targets.length || nudge.isPending}
                onClick={() => nudge.mutate(targets)}
              >
                {nudge.isPending ? <Spinner data-icon="inline-start" /> : <IconMail data-icon="inline-start" />}
                {t("nudgeAll", { count: targets.length })}
              </Button>
            )}
          </div>

          {(nudge.data || nudge.error) && (
            <p
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-xl border p-3 text-sm",
                nudge.error ? "border-destructive/30 bg-destructive/[0.06] text-destructive" : "border-success/30 bg-success/[0.06]",
              )}
            >
              {!nudge.error && <IconCircleCheck className="size-4 shrink-0 text-success" aria-hidden="true" />}
              {nudge.error?.message ?? nudge.data?.message}
            </p>
          )}

          {students.length === 0 ? (
            <p className="rounded-2xl border border-dashed bg-card p-6 text-center text-sm text-muted-foreground">{t("filterEmpty")}</p>
          ) : (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-xs">
              {students.map((student) => (
                <StudentRow
                  key={student.platformAccount}
                  student={student}
                  canNudge={canNudge}
                  nudgeable={nudgeable(student)}
                  pending={nudge.isPending}
                  onNudge={() => nudge.mutate([student.platformAccount])}
                />
              ))}
            </ul>
          )}

          {pagination.totalPages > 1 && (
            <nav className="flex items-center justify-between gap-3" aria-label={t("pagesLabel")}>
              <p className="text-xs text-muted-foreground tabular-nums">
                {t("pageOf", {
                  from: (pagination.page - 1) * AT_RISK_PAGE_SIZE + 1,
                  to: (pagination.page - 1) * AT_RISK_PAGE_SIZE + students.length,
                  total: pagination.totalItems,
                })}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!pagination.hasPrev} onClick={() => setPage((value) => value - 1)}>
                  {t("prev")}
                </Button>
                <Button variant="outline" size="sm" disabled={!pagination.hasNext} onClick={() => setPage((value) => value + 1)}>
                  {t("next")}
                </Button>
              </div>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}

function StudentRow({
  student,
  canNudge,
  nudgeable,
  pending,
  onNudge,
}: {
  student: AtRiskStudent;
  canNudge: boolean;
  nudgeable: boolean;
  pending: boolean;
  onNudge: () => void;
}) {
  const t = useTranslations("atRisk");
  const format = useFormatter();
  const now = useNow();
  const { platform } = usePlatform();
  const high = student.level === "HIGH";
  const name = student.contact.name || t("unnamed");
  const main = (["INACTIVE", "NEVER_STARTED", "EXPIRING"] as const).find((reason) => student.reasons.includes(reason)) ?? "INACTIVE";
  const whatsapp = whatsappHref(student.contact.phone, t(`whatsappText.${main}`, { name, platform: platform.name }));
  const past = (iso: string) => notAfter(iso, now);

  return (
    <li className="relative grid grid-cols-1 gap-x-5 gap-y-3 p-4 ps-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] lg:items-center">
      <span
        aria-hidden="true"
        className={cn("absolute inset-y-0 start-0 w-1", high ? "bg-destructive" : "bg-warning/60")}
      />

      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold",
            high ? "bg-destructive/10 text-destructive" : "bg-warning/12 text-warning",
          )}
        >
          {name.trim().charAt(0)}
        </span>
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-2">
            <span className="truncate font-medium">{name}</span>
            {high && <span className="shrink-0 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-medium text-destructive">{t("high")}</span>}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {student.reasons.map((reason) => {
              const { icon: Icon, tone } = REASON_STYLE[reason];
              return (
                <li key={reason} className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium", tone)}>
                  <Icon className="size-3" aria-hidden="true" />
                  {reason === "EXPIRING"
                    ? t("reason.EXPIRING", { days: student.daysLeft ?? 0 })
                    : t(`reason.${reason}`, { days: student.daysInactive })}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="min-w-0 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="text-muted-foreground">{t("progress")}</span>
          <span className="font-medium tabular-nums">{format.number(student.progressPercent / 100, { style: "percent" })}</span>
        </div>
        <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${student.progressPercent}%` }} />
        </span>
        <p className="truncate text-xs text-muted-foreground">
          {student.lastActivityAt
            ? t("lastActivity", { when: format.relativeTime(past(student.lastActivityAt), now) })
            : t("noActivity")}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
        {whatsapp && (
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<a href={whatsapp} target="_blank" rel="noreferrer" />}
            className="border-[#25D366]/40 text-[#128C4B] hover:bg-[#25D366]/10 hover:text-[#128C4B] dark:text-[#3ddc84]"
          >
            <IconBrandWhatsapp data-icon="inline-start" />
            {t("whatsapp")}
          </Button>
        )}

        {canNudge &&
          (student.lastNudgeAt && !nudgeable ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <IconMailCheck className="size-4 text-success" aria-hidden="true" />
              {t("nudged", { when: format.relativeTime(past(student.lastNudgeAt), now) })}
            </span>
          ) : (
            <Button
              variant="outline"
              size="sm"
              disabled={!nudgeable || pending}
              title={student.contact.email ? undefined : t("noEmail")}
              onClick={onNudge}
            >
              <IconMail data-icon="inline-start" />
              {student.contact.email ? t("nudge") : t("noEmailShort")}
            </Button>
          ))}
      </div>
    </li>
  );
}
