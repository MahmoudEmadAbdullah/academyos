"use client";

import { useState } from "react";
import { IconChecks, IconRobot } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";

import APPROVE_AI_GRADES from "../_graphql/mutations/approve-ai-grades";
import type { Exam } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { useAiGradingPlan, useGradingAnswers, useGradingQueue, useRunAiGrading } from "../_hooks/use-exams";
import { GradeForm } from "./grade-form";

export function ExamGrading({ exam }: { exam: Exam }) {
  const t = useTranslations("exams.grading");
  const tx = useTranslations("exams");
  const confirm = useConfirm();
  const format = useFormatter();
  const { can } = usePlatform();
  const canGrade = can("PLATFORM_EXAMS_GRADE");

  const queue = useGradingQueue(exam._id);
  const [picked, setPicked] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [all, setAll] = useState(false);

  const source = picked ?? queue.data?.find((row) => row.ungraded + row.review > 0)?.source ?? queue.data?.[0]?.source ?? null;
  const answers = useGradingAnswers(exam._id, source, page, all);
  const approve = useExamAction(APPROVE_AI_GRADES);

  const paper = exam.delivery === "PAPER";
  const aiEnabled = paper ? exam.paperAiReading : exam.gradingMode !== "MANUAL";
  const plan = useAiGradingPlan(exam._id, !paper && aiEnabled && canGrade && exam.status !== "DRAFT");
  const run = useRunAiGrading(exam._id);

  if (queue.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!queue.data?.length) {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("noEssays")}</p>;
  }

  const current = queue.data.find((row) => row.source === source);
  const reviewable = queue.data.reduce((sum, row) => sum + row.review, 0);

  return (
    <div className="space-y-5">
      {aiEnabled && (
        <section className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border bg-card p-4">
          <IconRobot className="size-6 shrink-0 text-icon" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">{paper ? t("paperAiTitle") : tx(`grading.mode.${exam.gradingMode}`)}</p>
            {paper ? (
              <p className="text-muted-foreground">{t(exam.paperAnswerScript === "EN" || exam.paperAnswerScript === "DIGITS" ? "paperAiAuto" : "paperAiReview")}</p>
            ) : (
              <p className="text-muted-foreground">
                {plan.data && plan.data.unique > 0
                  ? t("plan", { pending: plan.data.pending, unique: plan.data.unique, calls: plan.data.calls })
                  : t("planEmpty")}
                {plan.data && plan.data.overCap > 0 ? ` ${t("overCap", { count: plan.data.overCap })}` : ""}
              </p>
            )}
            {exam.aiUsage.calls > 0 && (
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("usage", {
                  answers: exam.aiUsage.answers,
                  calls: exam.aiUsage.calls,
                  skipped: exam.aiUsage.skipped,
                  tokens: format.number(exam.aiUsage.estimatedTokens),
                })}
              </p>
            )}
          </div>
          {canGrade && (
            <div className="flex flex-wrap gap-2">
              {reviewable > 0 && (
                <Button
                  variant="outline"
                  disabled={approve.isPending}
                  onClick={async () => {
                    const ok = await confirm({
                      title: t("approveAllTitle"),
                      description: t("approveAllConfirm", { count: reviewable }),
                      confirmLabel: t("approveAll", { count: reviewable }),
                    });
                    if (ok) approve.mutate({ exam: exam._id, source: null });
                  }}
                >
                  <IconChecks data-icon="inline-start" />
                  {t("approveAll", { count: reviewable })}
                </Button>
              )}
              {exam.status === "CLOSED" && (plan.data?.unique ?? 0) > 0 && (
                <Button disabled={run.isPending} onClick={() => run.mutate()}>
                  {run.isPending ? t("running") : t("run", { count: plan.data?.unique ?? 0 })}
                </Button>
              )}
            </div>
          )}
          {(run.error ?? approve.error) && (
            <p role="alert" className="basis-full text-sm text-destructive">{(run.error ?? approve.error)?.message}</p>
          )}
          {run.isSuccess && <p className="basis-full text-sm text-success">{t("queued")}</p>}
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <ul className="space-y-2" aria-label={t("questions")}>
          {queue.data.map((row, index) => {
            const todo = row.ungraded + row.review;
            return (
              <li key={row.source}>
                <button
                  type="button"
                  aria-current={row.source === source}
                  onClick={() => {
                    setPicked(row.source);
                    setPage(1);
                  }}
                  className={cn(
                    "w-full rounded-xl border bg-card p-3 text-start transition-colors",
                    row.source === source ? "border-primary/50 bg-secondary/50" : "hover:border-primary/30",
                  )}
                >
                  <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>{t("questionN", { index: index + 1 })} · {tx("points", { count: row.question.score })}</span>
                    {todo > 0 ? <Badge variant="warning">{t("todo", { count: todo })}</Badge> : <Badge variant="success">{t("done")}</Badge>}
                  </span>
                  <span className="mt-1.5 line-clamp-2 block text-sm">{row.question.text}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <section className="min-w-0 space-y-3">
          {current && (
            <header className="rounded-2xl border bg-card p-4">
              <p className="whitespace-pre-wrap text-[15px] leading-relaxed">{current.question.text}</p>
              {current.question.modelAnswer && (
                <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{tx("modelAnswer")}: </span>
                  {current.question.modelAnswer}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="flex rounded-lg border p-0.5" role="tablist">
                  {[false, true].map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      role="tab"
                      aria-selected={all === value}
                      onClick={() => {
                        setAll(value);
                        setPage(1);
                      }}
                      className={cn(
                        "rounded-md px-3 py-1 text-sm transition-colors",
                        all === value ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {value ? t("filterAll", { count: current.answers }) : t("filterTodo", { count: current.ungraded + current.review })}
                    </button>
                  ))}
                </div>
                {canGrade && current.review > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto"
                    disabled={approve.isPending}
                    onClick={() => approve.mutate({ exam: exam._id, source: current.source })}
                  >
                    <IconChecks data-icon="inline-start" />
                    {t("approveQuestion", { count: current.review })}
                  </Button>
                )}
              </div>
            </header>
          )}

          {answers.isPending ? (
            <Skeleton className="h-40 rounded-2xl" />
          ) : !answers.data?.data.length ? (
            <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
              {all ? t("noAnswers") : t("allDone")}
            </p>
          ) : (
            <>
              <ul className={cn("space-y-3 transition-opacity", answers.isFetching && "opacity-70")}>
                {answers.data.data.map((row) => (
                  <li key={row.attempt} className="rounded-2xl border bg-card p-4">
                    <header className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-medium">{row.name ?? tx("unnamed")}</span>
                      {row.answer.score === null ? (
                        <Badge variant="warning">{t("ungraded")}</Badge>
                      ) : row.answer.needsReview ? (
                        <Badge variant="default">{t("needsReview")}</Badge>
                      ) : (
                        <Badge variant="success">{t("gradedScore", { score: row.answer.score, max: answers.data.question.score })}</Badge>
                      )}
                    </header>
                    {row.answer.cropUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={row.answer.cropUrl} alt={t("paperCropAlt")} className="mb-2 w-full rounded-lg border bg-white" />
                        {row.answer.text && (
                          <p className="mb-3 whitespace-pre-wrap rounded-lg bg-muted/40 px-3 py-2 text-sm leading-relaxed">
                            <span className="font-medium">{t("paperRead")}: </span>
                            {row.answer.text}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="mb-3 whitespace-pre-wrap rounded-lg bg-muted/40 px-3 py-2 text-[15px] leading-relaxed">{row.answer.text}</p>
                    )}
                    <GradeForm
                      key={`${row.attempt}:${row.answer.score}:${row.answer.needsReview}`}
                      exam={exam._id}
                      attempt={row.attempt}
                      question={answers.data.question}
                      answer={row.answer}
                      editable={canGrade}
                    />
                  </li>
                ))}
              </ul>
              <DataPager pagination={answers.data.pagination} onPageChange={setPage} pageSizeOptions={[10]} />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
