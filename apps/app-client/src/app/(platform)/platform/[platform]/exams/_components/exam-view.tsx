"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  type TablerIcon,
  IconArrowRight,
  IconCalendarEvent,
  IconChecklist,
  IconClock,
  IconClockPlus,
  IconCopy,
  IconListNumbers,
  IconLock,
  IconPrinter,
  IconSpeakerphone,
  IconTrash,
  IconUsers,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { platformHref } from "@/lib/utils/platform-path";

import CLOSE_EXAM from "../_graphql/mutations/close-exam";
import DELETE_EXAM from "../_graphql/mutations/delete-exam";
import EXTEND_EXAM from "../_graphql/mutations/extend-exam";
import RELEASE_EXAM_RESULTS from "../_graphql/mutations/release-exam-results";
import { examPhase } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { useExam } from "../_hooks/use-exams";
import { ExamGrading } from "./exam-grading";
import { ExamResults } from "./exam-results";
import { ExamSetup, toLocalInput } from "./exam-setup";
import { PHASE_VARIANT } from "./exams-view";
import { PaperMarks } from "./paper-marks";
import { PaperSheets } from "./paper-sheets";
import { PaperUpload } from "./paper-upload";

const ONLINE_TABS = ["setup", "results", "grading"] as const;
const PAPER_TABS = ["setup", "sheets", "upload", "marks", "results", "grading"] as const;
type Tab = (typeof PAPER_TABS)[number];

export function ExamView({ examId }: { examId: string }) {
  const t = useTranslations("exams");
  const confirm = useConfirm();
  const format = useFormatter();
  const router = useRouter();
  const now = useNow({ updateInterval: 30_000 });
  const { subdomain, can } = usePlatform();

  const query = useExam(examId);
  const requested = useSearchParams().get("tab");
  const [picked, setPicked] = useState<Tab | null>((PAPER_TABS as readonly string[]).includes(requested ?? "") ? (requested as Tab) : null);
  const [extending, setExtending] = useState<string | null>(null);

  const close = useExamAction(CLOSE_EXAM);
  const extend = useExamAction(EXTEND_EXAM);
  const release = useExamAction(RELEASE_EXAM_RESULTS);
  const remove = useExamAction(DELETE_EXAM, ["exams"]);

  const paperPath = query.data?.exam.delivery === "PAPER";
  const backHref = platformHref(subdomain, paperPath ? "/paper" : "/exams");

  if (query.isPending) return <Skeleton className="h-72 rounded-2xl" />;
  if (!query.data) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        {t("notFound")}{" "}
        <Link href={backHref} className="font-medium text-primary hover:underline">
          {t("back")}
        </Link>
      </div>
    );
  }

  const { exam, forms } = query.data;
  const phase = examPhase(exam, now.getTime());
  const draft = exam.status === "DRAFT";
  const writable = can("PLATFORM_EXAMS_WRITE");
  const paper = exam.delivery === "PAPER";
  const tabs: readonly Tab[] = paper ? PAPER_TABS : ONLINE_TABS;
  const tab: Tab = draft
    ? "setup"
    : picked && tabs.includes(picked)
      ? picked
      : paper && !exam.resultsReleasedAt
        ? "upload"
        : exam.counts.toReview > 0
          ? "grading"
          : "results";
  const error = close.error ?? extend.error ?? release.error ?? remove.error;

  return (
    <div className="space-y-5">
      <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <IconArrowRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
        {t("back")}
      </Link>

      <header className="relative overflow-hidden rounded-3xl border bg-card p-5 shadow-xs sm:p-6">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/6 to-transparent" />

        <div className="relative flex flex-wrap items-start gap-4">
          <IconChecklist className="size-9 shrink-0 text-icon" aria-hidden="true" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 truncate text-2xl font-semibold tracking-tight">{exam.title}</h1>
              <Badge variant={PHASE_VARIANT[phase]}>{paper && phase === "OPEN" ? t("paper.phaseCollecting") : t(`phase.${phase}`)}</Badge>
              {exam.resultsReleasedAt && <Badge variant="success">{t("released")}</Badge>}
              {exam.kind === "HOMEWORK" && <Badge variant="default">{t("homeworkBadge")}</Badge>}
            </div>

            <ul className="mt-3 flex flex-wrap gap-2 text-sm">
              {exam.opensAt && exam.closesAt && (
                <Chip icon={IconCalendarEvent}>
                  {format.dateTimeRange(new Date(exam.opensAt), new Date(exam.closesAt), { dateStyle: "medium", timeStyle: "short" })}
                </Chip>
              )}
              {paper && <Chip icon={IconPrinter}>{t("paper.chip")}</Chip>}
              {exam.durationMin ? <Chip icon={IconClock}>{t("minutes", { count: exam.durationMin })}</Chip> : null}
              <Chip icon={IconCopy}>{t("list.forms", { count: exam.counts.forms })}</Chip>
              <Chip icon={IconListNumbers}>{t("list.questions", { count: exam.counts.questions })}</Chip>
              {!draft && <Chip icon={IconUsers}>{t("list.submitted", { count: exam.counts.submitted })}</Chip>}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            {writable && (phase === "OPEN" || phase === "SCHEDULED") && (
              <>
                {!paper && (
                  <Button variant="outline" onClick={() => setExtending(extending === null ? toLocalInput(exam.closesAt) : null)}>
                    <IconClockPlus data-icon="inline-start" />
                    {t("action.extend")}
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={close.isPending}
                  onClick={async () => {
                    const ok = await confirm({
                      title: paper ? t("paper.close") : t("action.close"),
                      description: paper ? t("paper.closeConfirm") : t("action.closeConfirm"),
                      confirmLabel: paper ? t("paper.close") : t("action.close"),
                    });
                    if (ok) close.mutate({ exam: examId });
                  }}
                >
                  <IconLock data-icon="inline-start" />
                  {paper ? t("paper.close") : t("action.close")}
                </Button>
              </>
            )}
            {can("PLATFORM_EXAMS_RESULTS") && exam.status === "CLOSED" && exam.resultPolicy === "MANUAL" && !exam.resultsReleasedAt && (
              <Button
                disabled={release.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: t("action.release"),
                    description:
                      exam.counts.toReview > 0
                        ? t("action.releasePending", { count: exam.counts.toReview })
                        : t("action.releaseConfirm"),
                    confirmLabel: t("action.release"),
                  });
                  if (ok) release.mutate({ exam: examId });
                }}
              >
                <IconSpeakerphone data-icon="inline-start" />
                {t("action.release")}
              </Button>
            )}
            {writable && exam.status !== "PUBLISHED" && (
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive hover:text-destructive"
                disabled={remove.isPending}
                onClick={async () => {
                  const ok = await confirm({
                    title: t("action.deleteTitle"),
                    description: t("action.deleteConfirm"),
                    confirmLabel: t("delete"),
                    destructive: true,
                  });
                  if (ok) remove.mutate({ exam: examId }, { onSuccess: () => router.push(backHref) });
                }}
                aria-label={t("delete")}
              >
                <IconTrash />
              </Button>
            )}
          </div>
        </div>

        {extending !== null && (
          <form
            className="relative mt-4 flex flex-wrap items-end gap-2 rounded-2xl bg-muted/50 p-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!extending) return;
              extend.mutate({ exam: examId, closesAt: new Date(extending).toISOString() }, { onSuccess: () => setExtending(null) });
            }}
          >
            <label className="space-y-1 text-sm">
              <span className="block text-muted-foreground">{t("action.newClose")}</span>
              <Input type="datetime-local" dir="ltr" value={extending} onChange={(event) => setExtending(event.target.value)} required />
            </label>
            <Button type="submit" disabled={extend.isPending}>{t("save")}</Button>
          </form>
        )}

        {error && (
          <p role="alert" className="relative mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error.message}</p>
        )}
      </header>

      {!draft && (
        <div className="flex w-full gap-1 overflow-x-auto rounded-xl bg-muted p-1 sm:w-fit" role="tablist">
          {tabs.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setPicked(key)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-medium transition-colors sm:flex-none",
                tab === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t(`tab.${key}`)}
              {key === "grading" && exam.counts.toReview > 0 && (
                <span className="rounded-full bg-warning/15 px-1.5 text-xs text-warning tabular-nums">
                  {format.number(exam.counts.toReview)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {tab === "setup" ? (
        <ExamSetup key={exam._id} exam={exam} forms={forms} />
      ) : tab === "sheets" ? (
        <PaperSheets exam={exam} forms={forms} />
      ) : tab === "upload" ? (
        <PaperUpload exam={exam} />
      ) : tab === "marks" ? (
        <PaperMarks exam={exam} />
      ) : tab === "results" ? (
        <ExamResults exam={exam} />
      ) : (
        <ExamGrading exam={exam} />
      )}
    </div>
  );
}

function Chip({ icon: Icon, children }: { icon: TablerIcon; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-muted-foreground">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="text-foreground">{children}</span>
    </li>
  );
}
