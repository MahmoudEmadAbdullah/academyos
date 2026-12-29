"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconCalendarClock, IconEye, IconEyeOff } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { IconBadge } from "@/components/custom/icon-badge";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { usePlatform } from "@/components/providers/components/platform.provider";

import RELEASE_EXAM_RESULTS from "../_graphql/mutations/release-exam-results";
import SCHEDULE_EXAM_RESULTS from "../_graphql/mutations/schedule-exam-results";
import WITHDRAW_EXAM_RESULTS from "../_graphql/mutations/withdraw-exam-results";
import type { Exam } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";

const localInput = (date: Date) => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export function ReleaseCard({ exam, graded, pending }: { exam: Exam; graded: number; pending: number }) {
  const t = useTranslations("exams.release");
  const format = useFormatter();
  const confirm = useConfirm();
  const { can } = usePlatform();
  const canGrade = can("PLATFORM_EXAMS_RESULTS");
  const canWithdraw = canGrade;

  const release = useExamAction(RELEASE_EXAM_RESULTS);
  const schedule = useExamAction(SCHEDULE_EXAM_RESULTS);
  const withdraw = useExamAction(WITHDRAW_EXAM_RESULTS);
  const [when, setWhen] = useState(() => (exam.releaseAt ? localInput(new Date(exam.releaseAt)) : ""));
  const [withdrawing, setWithdrawing] = useState(false);
  const [reason, setReason] = useState("");

  if (exam.status === "DRAFT") return null;

  const open = Boolean(exam.resultsOpen);
  const closed = exam.status === "CLOSED";
  const at = (iso: string) => format.dateTime(new Date(iso), { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const state = open
    ? exam.resultPolicy === "IMMEDIATE"
      ? t("state.immediate")
      : exam.resultsReleasedAt
        ? t("state.released", { at: at(exam.resultsReleasedAt) })
        : t("state.releasedScheduled")
    : exam.resultPolicy === "SCHEDULED" && exam.releaseAt
      ? closed
        ? t("state.scheduled", { at: at(exam.releaseAt) })
        : t("state.scheduledAfterClose", { at: at(exam.releaseAt) })
      : t("state.hidden");
  const error = release.error ?? schedule.error ?? withdraw.error;

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 basis-72 space-y-1">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <IconBadge icon={open ? IconEye : exam.resultPolicy === "SCHEDULED" ? IconCalendarClock : IconEyeOff} size="sm" />
            {t("title")}
          </h2>
          <p className="text-sm">{state}</p>
        </div>
        <Badge variant={open ? "success" : exam.resultPolicy === "SCHEDULED" ? "default" : "muted"}>
          {open ? t("badge.open") : exam.resultPolicy === "SCHEDULED" ? t("badge.scheduled") : t("badge.hidden")}
        </Badge>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">{t("ready")}</dt>
          <dd className="text-xl font-semibold tabular-nums">{graded}</dd>
        </div>
        <div className="rounded-xl bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">{t("pending")}</dt>
          <dd className="text-xl font-semibold tabular-nums">{pending}</dd>
        </div>
        <div className="rounded-xl bg-muted/40 p-3">
          <dt className="text-xs text-muted-foreground">{t("sees")}</dt>
          <dd className="text-sm font-medium">{t(`reveal.${exam.reveal}`)}</dd>
        </div>
      </dl>
      {pending > 0 && <p className="text-xs leading-relaxed text-muted-foreground">{t("pendingHint")}</p>}

      {canGrade && !open && (
        <div className="flex flex-wrap items-end gap-2 border-t pt-4">
          {closed && (
            <Button
              disabled={release.isPending}
              onClick={async () => {
                const ok = await confirm({
                  title: t("releaseNow"),
                  description: pending ? t("releasePending", { count: pending }) : t("releaseConfirm"),
                  confirmLabel: t("releaseNow"),
                });
                if (ok) release.mutate({ exam: exam._id });
              }}
            >
              {t("releaseNow")}
            </Button>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Input type="datetime-local" dir="ltr" className="h-9 w-auto" aria-label={t("scheduleAt")} value={when} onChange={(event) => setWhen(event.target.value)} />
            <Button variant="outline" disabled={schedule.isPending || !when} onClick={() => schedule.mutate({ exam: exam._id, releaseAt: new Date(when).toISOString() })}>
              {exam.resultPolicy === "SCHEDULED" ? t("reschedule") : t("schedule")}
            </Button>
            {exam.resultPolicy === "SCHEDULED" && (
              <Button variant="ghost" disabled={schedule.isPending} onClick={() => schedule.mutate({ exam: exam._id, releaseAt: null })}>
                {t("unschedule")}
              </Button>
            )}
          </div>
        </div>
      )}

      {open && canWithdraw && (
        <div className="space-y-2 border-t pt-4">
          {withdrawing ? (
            <form
              className="flex flex-wrap items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                withdraw.mutate(
                  { exam: exam._id, reason: reason.trim() },
                  {
                    onSuccess: () => {
                      setWithdrawing(false);
                      setReason("");
                    },
                  },
                );
              }}
            >
              <Input
                className="h-9 min-w-56 flex-1"
                maxLength={300}
                value={reason}
                placeholder={t("withdrawReason")}
                aria-label={t("withdrawReason")}
                onChange={(event) => setReason(event.target.value)}
              />
              <Button type="submit" variant="destructive" size="sm" disabled={withdraw.isPending || !reason.trim()}>
                {t("withdraw")}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setWithdrawing(false)}>
                {t("cancel")}
              </Button>
            </form>
          ) : (
            <Button variant="outline" size="sm" className="text-destructive" onClick={() => setWithdrawing(true)}>
              {t("withdraw")}
            </Button>
          )}
          <p className="text-xs text-muted-foreground">{t("withdrawHint")}</p>
        </div>
      )}

      {(exam.resultsWithdrawals ?? []).length > 0 && (
        <ul className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
          {(exam.resultsWithdrawals ?? []).map((row, index) => (
            <li key={index}>{t("withdrawnAt", { at: at(row.at), reason: row.reason })}</li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-destructive">{error.message}</p>}
    </section>
  );
}
