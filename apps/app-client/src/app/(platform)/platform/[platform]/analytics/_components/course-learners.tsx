"use client";

import { useState } from "react";
import { IconChartAreaLine, IconCheck, IconFileText, IconPlayerPlay, IconTypography } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { notAfter } from "@academyos/frontend-shared/lib/utils/format";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import {
  LEARNERS_PAGE_SIZE,
  type LearnerProgress,
  type LessonEngagement,
  useCourseLearnersProgress,
} from "../_hooks/use-course-learners-progress";
import { LessonHeatmapDialog } from "./lesson-heatmap";

const KIND_ICON = { VIDEO: IconPlayerPlay, FILE: IconFileText, TEXT: IconTypography } as const;

export function CourseLearners({ course }: { course: string }) {
  const t = useTranslations("analytics.courses");
  const [page, setPage] = useState(1);

  const { data, isPending, isError, isPlaceholderData } = useCourseLearnersProgress(course, page);

  if (isError) return <p className="text-sm text-muted-foreground">{t("learnersError")}</p>;
  if (isPending || !data) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <LessonList lessons={data.lessons} />

      <section className={cn("space-y-3 transition-opacity", isPlaceholderData && "opacity-60")}>
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm font-semibold">{t("matrixTitle")}</h4>
          <p className="text-xs text-muted-foreground">{t("matrixHint")}</p>
        </header>

        <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-md bg-success text-white">
              <IconCheck className="size-3" aria-hidden="true" />
            </span>
            {t("cellCompleted")}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-md bg-primary/12 text-[9px] font-medium text-primary">
              %
            </span>
            {t("cellPartial")}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-md bg-muted/60 text-muted-foreground/60">·</span>
            {t("cellUnopened")}
          </li>
        </ul>

        <LearnersMatrix lessons={data.lessons} learners={data.learners} />

        {data.pagination.totalPages > 1 && (
          <nav className="flex items-center justify-between gap-3" aria-label={t("pagesLabel")}>
            <p className="text-xs text-muted-foreground tabular-nums">
              {t("pageOf", {
                from: (data.pagination.page - 1) * LEARNERS_PAGE_SIZE + 1,
                to: (data.pagination.page - 1) * LEARNERS_PAGE_SIZE + data.learners.length,
                total: data.pagination.totalItems,
              })}
            </p>
            <div className="flex gap-2">
              <PageButton disabled={!data.pagination.hasPrev} onClick={() => setPage((value) => value - 1)}>
                {t("prev")}
              </PageButton>
              <PageButton disabled={!data.pagination.hasNext} onClick={() => setPage((value) => value + 1)}>
                {t("next")}
              </PageButton>
            </div>
          </nav>
        )}
      </section>
    </div>
  );
}

function PageButton({ disabled, onClick, children }: { disabled: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-secondary/50 disabled:pointer-events-none disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function LessonList({ lessons }: { lessons: LessonEngagement[] }) {
  const t = useTranslations("analytics.courses");
  const format = useFormatter();
  const peak = Math.max(1, ...lessons.map((lesson) => lesson.started));
  const [heat, setHeat] = useState<LessonEngagement | null>(null);

  return (
    <section className="space-y-3">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold">{t("lessonsTitle")}</h4>
        <p className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary/30" aria-hidden="true" />
            {t("legendOpened")}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" aria-hidden="true" />
            {t("legendCompleted")}
          </span>
        </p>
      </header>

      <ol className="divide-y rounded-xl border bg-card">
        {lessons.map((lesson, index) => {
          const Icon = KIND_ICON[lesson.kind] ?? IconFileText;
          return (
            <li key={lesson._id} className="grid grid-cols-1 gap-x-4 gap-y-1.5 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto_auto] sm:items-center">
              <p className="flex min-w-0 items-center gap-2 text-sm">
                <span className="w-5 shrink-0 text-xs text-muted-foreground tabular-nums">{format.number(index + 1)}</span>
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="truncate">{lesson.title}</span>
              </p>

              <span className="relative block h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span
                  className="absolute inset-y-0 start-0 rounded-full bg-primary/30"
                  style={{ width: `${(lesson.started / peak) * 100}%` }}
                />
                <span
                  className="absolute inset-y-0 start-0 rounded-full bg-success"
                  style={{ width: `${(lesson.completed / peak) * 100}%` }}
                />
              </span>

              <p className="text-xs text-muted-foreground tabular-nums sm:text-end">
                {lesson.started === 0
                  ? t("lessonUnopened")
                  : t("lessonStats", {
                      started: lesson.started,
                      completed: lesson.completed,
                      average: format.number((lesson.averagePercent ?? 0) / 100, { style: "percent" }),
                    })}
              </p>

              <span className="sm:w-36 sm:text-end">
                {lesson.kind === "VIDEO" && lesson.started > 0 && (
                  <button
                    type="button"
                    onClick={() => setHeat(lesson)}
                    className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary/5"
                  >
                    <IconChartAreaLine className="size-3.5" aria-hidden="true" />
                    {t("heatOpen")}
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ol>

      <LessonHeatmapDialog lesson={heat} onClose={() => setHeat(null)} />
    </section>
  );
}

function LearnersMatrix({ lessons, learners }: { lessons: LessonEngagement[]; learners: LearnerProgress[] }) {
  const t = useTranslations("analytics.courses");
  const format = useFormatter();
  const now = useNow();

  if (learners.length === 0) {
    return <p className="rounded-xl border border-dashed bg-card p-4 text-sm text-muted-foreground">{t("noLearners")}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky start-0 z-10 min-w-44 border-b bg-card px-4 py-2.5 text-start text-xs font-medium text-muted-foreground">
              {t("student")}
            </th>
            <th scope="col" className="whitespace-nowrap border-b px-3 py-2.5 text-start text-xs font-medium text-muted-foreground">
              {t("done")}
            </th>
            {lessons.map((lesson, index) => (
              <th
                key={lesson._id}
                scope="col"
                title={lesson.title}
                className="border-b px-1 py-2.5 text-center text-xs font-medium text-muted-foreground tabular-nums"
              >
                <span aria-hidden="true">{format.number(index + 1)}</span>
                <span className="sr-only">{lesson.title}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {learners.map((learner) => {
            const cells = new Map(learner.cells.map((cell) => [cell.lesson, cell]));
            return (
              <tr key={learner.platformAccount} className="[&:not(:last-child)>*]:border-b">
                <th scope="row" className="sticky start-0 z-10 bg-card px-4 py-2.5 text-start font-normal">
                  <span className="block max-w-52 truncate font-medium">{learner.name ?? t("unnamed")}</span>
                  {learner.lastActivityAt && (
                    <time dateTime={learner.lastActivityAt} className="block text-xs text-muted-foreground">
                      {format.relativeTime(notAfter(learner.lastActivityAt, now), now)}
                    </time>
                  )}
                </th>
                <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground tabular-nums">
                  {t("doneOf", { completed: learner.completedLessons, total: lessons.length })}
                </td>
                {lessons.map((lesson) => {
                  const cell = cells.get(lesson._id);
                  return (
                    <td key={lesson._id} className="px-1 py-2.5 text-center">
                      <span
                        title={`${lesson.title} — ${
                          !cell ? t("cellUnopened") : cell.completed ? t("cellCompleted") : format.number(cell.percent / 100, { style: "percent" })
                        }`}
                        className={cn(
                          "mx-auto grid size-8 place-items-center rounded-lg text-[11px] font-medium tabular-nums",
                          !cell && "bg-muted/60 text-muted-foreground/60",
                          cell?.completed && "bg-success text-white",
                          cell && !cell.completed && "bg-primary/12 text-primary",
                        )}
                      >
                        {!cell ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="sr-only">{t("cellUnopened")}</span>
                          </>
                        ) : cell.completed ? (
                          <>
                            <IconCheck className="size-4" aria-hidden="true" />
                            <span className="sr-only">{t("cellCompleted")}</span>
                          </>
                        ) : (
                          format.number(cell.percent)
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
