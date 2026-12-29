"use client";

import { useState } from "react";
import { type TablerIcon, IconChartBar, IconChecks, IconTrendingDown, IconTrendingUp } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";

import VOID_EXAM_QUESTION from "../_graphql/mutations/void-exam-question";
import { type AttemptStatus, type Exam, type VoidPolicy, formLetter } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { useExamAttempt, useExamAttempts, useExamStats } from "../_hooks/use-exams";
import { GradeForm } from "./grade-form";
import { ReleaseCard } from "./release-card";
import { DifficultyBadge, QuestionCard, TypeBadge } from "./question-card";

const STATUS_VARIANT: Record<AttemptStatus, "default" | "warning" | "success"> = {
  IN_PROGRESS: "default",
  SUBMITTED: "warning",
  GRADED: "success",
};

const BUCKETS = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];

export function ExamResults({ exam }: { exam: Exam }) {
  const t = useTranslations("exams.results");
  const tx = useTranslations("exams");
  const confirm = useConfirm();
  const format = useFormatter();
  const locale = useLocale();
  const { can } = usePlatform();
  const canGrade = can("PLATFORM_EXAMS_GRADE");

  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);

  const stats = useExamStats(exam._id);
  const attempts = useExamAttempts(exam._id, page);
  const voidQuestion = useExamAction(VOID_EXAM_QUESTION);

  const percent = (value: number | null) =>
    value === null ? "—" : format.number(value, { style: "percent", maximumFractionDigits: 0 });

  const submitted = exam.counts.submitted;
  const graded = stats.data?.graded ?? 0;

  const tiles: { key: string; icon: TablerIcon; bar: string; value: string; ratio: number | null }[] = [
    { key: "graded", icon: IconChecks, bar: "bg-primary", value: t("gradedOf", { graded, submitted }), ratio: submitted ? graded / submitted : null },
    { key: "average", icon: IconChartBar, bar: "bg-primary", value: percent(stats.data?.average ?? null), ratio: stats.data?.average ?? null },
    { key: "highest", icon: IconTrendingUp, bar: "bg-success", value: percent(stats.data?.highest ?? null), ratio: stats.data?.highest ?? null },
    { key: "lowest", icon: IconTrendingDown, bar: "bg-warning", value: percent(stats.data?.lowest ?? null), ratio: stats.data?.lowest ?? null },
  ];

  const questions = [...(stats.data?.questions ?? [])].sort((a, b) => (a.successRate ?? 2) - (b.successRate ?? 2));

  return (
    <div className="space-y-5">
      <ReleaseCard exam={exam} graded={graded} pending={stats.data?.pending ?? exam.counts.toReview} />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ key, icon: Icon, bar, value, ratio }) => (
          <div key={key} className="rounded-2xl border bg-card p-4 shadow-xs">
            <div className="flex items-center gap-2.5">
              <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
              <dt className="min-w-0 truncate text-sm text-muted-foreground">{t(`tile.${key}`)}</dt>
            </div>
            <dd className="mt-3 text-[1.7rem] font-semibold tabular-nums leading-[1.4] tracking-tight">
              {stats.isPending ? "…" : value}
            </dd>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", bar)} style={{ width: `${(ratio ?? 0) * 100}%` }} />
            </span>
            <p className="mt-2 truncate text-xs text-muted-foreground">{t(`tileHint.${key}`)}</p>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="text-base font-semibold">{t("distributionTitle")}</h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">{t("distributionHint")}</p>
          {!stats.data?.graded ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{t("noGraded")}</p>
          ) : (
            <div dir="ltr" className="h-52" role="img" aria-label={t("distributionTitle")}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.data.distribution.map((count, index) => ({ bucket: BUCKETS[index], count }))}
                  margin={{ top: 8, right: 4, bottom: 0, left: 4 }}
                  accessibilityLayer
                >
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                  <XAxis dataKey="bucket" tickLine={false} axisLine={false} tickMargin={10} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <YAxis orientation="right" width={32} tickLine={false} axisLine={false} allowDecimals={false} tickCount={4} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
                  <Tooltip
                    cursor={{ fill: "var(--muted)", fillOpacity: 0.5 }}
                    content={({ active, payload }) => {
                      const row = active ? (payload?.[0]?.payload as { bucket: string; count: number } | undefined) : undefined;
                      if (!row) return null;
                      return (
                        <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-popover-foreground shadow-md">
                          <p className="text-sm font-semibold tabular-nums leading-tight">{t("students", { count: row.count })}</p>
                          <p className="text-[11px] leading-tight text-muted-foreground">{row.bucket}</p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" fill="var(--primary)" maxBarSize={56} radius={[5, 5, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border bg-card p-5 shadow-xs">
          <h2 className="text-base font-semibold">{t("formsTitle")}</h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">{t("formsHint")}</p>
          <ul className="space-y-3">
            {(stats.data?.forms ?? []).map((form) => (
              <li key={form.index}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{tx("form", { letter: formLetter(form.index, locale) })} · <span className="text-muted-foreground">{t("students", { count: form.attempts })}</span></span>
                  <span className="font-semibold tabular-nums">{percent(form.average)}</span>
                </div>
                <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(form.average ?? 0) * 100}%` }} />
                </span>
                {form.smallSample && (stats.data?.forms.length ?? 0) > 1 && <p className="mt-1 text-xs text-warning">{t("smallSample")}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {stats.data && (stats.data.tags.length > 0 || stats.data.followUp.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <h2 className="text-base font-semibold">{t("report.tagsTitle")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("report.tagsHint")}</p>
            {stats.data.tags.length ? (
              <ul className="mt-3 space-y-2">
                {stats.data.tags.slice(0, 8).map((row) => (
                  <li key={row.tag} className="text-sm">
                    <span className="flex items-center justify-between gap-3">
                      <span className="min-w-0 truncate">{row.tag}</span>
                      <span className="tabular-nums text-muted-foreground">{percent(row.successRate)}</span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                      <span
                        className={row.successRate !== null && row.successRate < 0.6 ? "block h-full bg-warning" : "block h-full bg-success"}
                        style={{ width: `${(row.successRate ?? 0) * 100}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{t("report.noTags")}</p>
            )}
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-xs">
            <h2 className="text-base font-semibold">{t("report.followUpTitle", { count: stats.data.followUp.length })}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{t("report.followUpHint")}</p>
            {stats.data.followUp.length ? (
              <ul className="mt-3 divide-y text-sm">
                {stats.data.followUp.slice(0, 30).map((row) => (
                  <li key={row.platformAccount} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate">{row.name ?? t("report.unnamed")}</span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="tabular-nums">{percent(row.ratio)}</span>
                      {row.reasons.map((reason) => (
                        <Badge key={reason} variant={reason === "LOW" ? "warning" : "muted"}>
                          {reason === "DROPPED" && row.previous !== null
                            ? t("report.reason.DROPPED", { previous: percent(row.previous) })
                            : t(`report.reason.${reason}`)}
                        </Badge>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{t("report.noFollowUp")}</p>
            )}
          </section>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <header className="border-b px-5 py-4">
          <h2 className="text-base font-semibold">{t("questionsTitle")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("questionsHint")}</p>
        </header>
        <ul className="divide-y">
          {questions.map((question) => (
            <li key={question.source} className="grid grid-cols-1 gap-x-4 gap-y-2 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-center">
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm">{question.text}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5">
                  <TypeBadge type={question.type} />
                  <DifficultyBadge difficulty={question.difficulty} />
                  {question.voided && <Badge variant="muted">{t(`voided.${question.voided}`)}</Badge>}
                </p>
                {question.commonMistake && question.graded > 0 && (
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {t("commonMistake", {
                      answer:
                        question.commonMistake.text ??
                        (question.commonMistake.boolean === null ? "—" : question.commonMistake.boolean ? tx("true") : tx("false")),
                      percent: Math.round((question.commonMistake.count / question.graded) * 100),
                      count: question.commonMistake.count,
                    })}
                  </p>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold tabular-nums">
                  {percent(question.successRate)}{" "}
                  <span className="text-xs font-normal text-muted-foreground">{t("success")}</span>
                </p>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className={question.successRate !== null && question.successRate < 0.34 ? "block h-full bg-destructive" : "block h-full bg-success"}
                    style={{ width: `${(question.successRate ?? 0) * 100}%` }}
                  />
                </span>
              </div>
              {canGrade && (
                <NativeSelect
                  className="w-auto"
                  aria-label={t("voidLabel")}
                  value={question.voided ?? ""}
                  disabled={voidQuestion.isPending}
                  onChange={async (event) => {
                    const policy = (event.target.value || null) as VoidPolicy | null;
                    if (policy && !(await confirm({ title: t("voidTitle"), description: t("voidConfirm") }))) return;
                    voidQuestion.mutate({ input: { exam: exam._id, source: question.source, policy } });
                  }}
                >
                  <option value="">{t("void.keep")}</option>
                  <option value="FULL_MARKS">{t("void.FULL_MARKS")}</option>
                  <option value="DROP">{t("void.DROP")}</option>
                </NativeSelect>
              )}
            </li>
          ))}
        </ul>
        {voidQuestion.error && <p role="alert" className="border-t px-5 py-2 text-sm text-destructive">{voidQuestion.error.message}</p>}
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
        <h2 className="border-b px-5 py-4 text-base font-semibold">{t("studentsTitle")}</h2>
        {attempts.isPending ? (
          <Skeleton className="m-5 h-32 rounded-xl" />
        ) : !attempts.data?.data.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">{t("noAttempts")}</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th scope="col" className="px-5 py-2.5 text-start font-medium">{t("col.student")}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t("col.form")}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t("col.status")}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t("col.score")}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t("col.submitted")}</th>
                    <th scope="col" className="px-5 py-2.5 text-start font-medium">{t("col.blur")}</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.data.data.map((attempt) => (
                    <tr key={attempt._id} className="border-t transition-colors hover:bg-muted/40">
                      <th scope="row" className="px-5 py-3 text-start font-medium">
                        <button type="button" className="text-start hover:text-primary hover:underline" onClick={() => setOpen(attempt._id)}>
                          {attempt.name ?? tx("unnamed")}
                        </button>
                      </th>
                      <td className="px-3 py-3">{formLetter(attempt.formIndex, locale)}</td>
                      <td className="px-3 py-3">
                        <Badge variant={STATUS_VARIANT[attempt.status]}>
                          {attempt.toReview > 0 ? t("toReview", { count: attempt.toReview }) : t(`status.${attempt.status}`)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {attempt.status === "IN_PROGRESS" ? "—" : `${format.number(attempt.score)} / ${format.number(attempt.maxScore)}`}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {attempt.submittedAt ? format.dateTime(new Date(attempt.submittedAt), { dateStyle: "medium", timeStyle: "short" }) : "—"}
                      </td>
                      <td className="px-5 py-3 tabular-nums text-muted-foreground">{attempt.blurCount ? format.number(attempt.blurCount) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t px-5 py-3">
              <DataPager pagination={attempts.data.pagination} onPageChange={setPage} pageSizeOptions={[20]} />
            </div>
          </>
        )}
      </section>

      <AttemptSheet exam={exam._id} resultsOpen={Boolean(exam.resultsOpen)} attempt={open} onClose={() => setOpen(null)} editable={canGrade} />
    </div>
  );
}

function AttemptSheet({
  exam,
  resultsOpen,
  attempt,
  onClose,
  editable,
}: {
  exam: string;
  resultsOpen: boolean;
  attempt: string | null;
  onClose: () => void;
  editable: boolean;
}) {
  const t = useTranslations("exams.results");
  const tx = useTranslations("exams");
  const format = useFormatter();
  const locale = useLocale();
  const paper = useExamAttempt(exam, attempt);

  return (
    <Sheet open={Boolean(attempt)} onOpenChange={(next) => !next && onClose()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{paper.data?.attempt.name ?? tx("unnamed")}</SheetTitle>
          <SheetDescription>
            {paper.data
              ? `${tx("form", { letter: formLetter(paper.data.attempt.formIndex, locale) })} · ${format.number(paper.data.attempt.score)} / ${format.number(paper.data.attempt.maxScore)}`
              : t("loadingPaper")}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-3 p-4">
          {paper.isPending && <Skeleton className="h-48 rounded-2xl" />}
          {paper.data?.attempt.status === "IN_PROGRESS" && (
            <p className="rounded-lg bg-secondary/60 px-3 py-2 text-sm">{t("stillTaking")}</p>
          )}
          {paper.data?.questions.map((question, index) => {
            const answer = paper.data.answers.find((item) => item.question === question._id);
            return (
              <QuestionCard
                key={question._id}
                question={question}
                index={index}
                picked={answer ? { option: answer.option, boolean: answer.boolean } : undefined}
                actions={
                  answer && answer.score !== null ? (
                    <span className="text-sm font-semibold tabular-nums">
                      {format.number(answer.score)} / {format.number(question.score)}
                    </span>
                  ) : undefined
                }
                footer={
                  question.type === "ESSAY" && answer ? (
                    <div className="mt-3 space-y-3 border-t pt-3">
                      <p className="whitespace-pre-wrap rounded-lg bg-muted/40 px-3 py-2 text-[15px] leading-relaxed">
                        {answer.text || <span className="text-muted-foreground">{t("noAnswer")}</span>}
                      </p>
                      {answer.text && paper.data.attempt.status !== "IN_PROGRESS" && (
                        <GradeForm
                          key={`${answer.score}:${answer.needsReview}`}
                          exam={exam}
                          attempt={paper.data.attempt._id}
                          question={question}
                          answer={answer}
                          editable={editable}
                          needsReason={resultsOpen && paper.data.attempt.status === "GRADED"}
                        />
                      )}
                    </div>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
