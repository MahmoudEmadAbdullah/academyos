"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type FollowUpRow, type HomeworkState, useLessonFollowUp } from "../_hooks/use-lesson-homework";

type Filter = "all" | "notSubmitted" | "notOpened" | "notCompleted";

const TONE: Record<HomeworkState, "success" | "warning" | "destructive" | "muted" | "default"> = {
  none: "muted",
  not_started: "muted",
  in_progress: "warning",
  submitted: "default",
  graded: "success",
  missed: "destructive",
};

export function LessonFollowUp({ lessonId }: { lessonId: string }) {
  const t = useTranslations("courses.followUp");
  const format = useFormatter();
  const data = useLessonFollowUp(lessonId);
  const [filter, setFilter] = useState<Filter>("all");

  const rows = useMemo(() => {
    const all = data.data?.rows ?? [];
    const keep: Record<Filter, (row: FollowUpRow) => boolean> = {
      all: () => true,
      notSubmitted: (row) => row.homeworkState === "not_started" || row.homeworkState === "in_progress" || row.homeworkState === "missed",
      notOpened: (row) => !row.opened,
      notCompleted: (row) => !row.completed,
    };
    return all.filter(keep[filter]);
  }, [data.data?.rows, filter]);

  if (data.isPending) return <Skeleton className="h-48 rounded-xl" />;
  if (data.error || !data.data) return <p className="text-sm text-destructive">{data.error?.message ?? t("loadError")}</p>;

  const all = data.data.rows;
  const homework = data.data.homework;
  const counts = {
    opened: all.filter((row) => row.opened).length,
    completed: all.filter((row) => row.completed).length,
    submitted: all.filter((row) => row.homeworkState === "submitted" || row.homeworkState === "graded").length,
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5 text-sm">
          <Badge variant="muted">{t("count.students", { count: all.length })}</Badge>
          <Badge variant="default">{t("count.opened", { count: counts.opened })}</Badge>
          <Badge variant="success">{t("count.completed", { count: counts.completed })}</Badge>
          {homework && <Badge variant="success">{t("count.submitted", { count: counts.submitted })}</Badge>}
        </div>
        <NativeSelect aria-label={t("filter")} className="h-9 w-auto" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
          <option value="all">{t("filters.all")}</option>
          {homework && <option value="notSubmitted">{t("filters.notSubmitted")}</option>}
          <option value="notCompleted">{t("filters.notCompleted")}</option>
          <option value="notOpened">{t("filters.notOpened")}</option>
        </NativeSelect>
      </div>
      {!homework && <p className="text-xs text-muted-foreground">{t("noHomework")}</p>}
      {!rows.length ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{all.length ? t("noMatch") : t("empty")}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {rows.map((row) => (
            <li key={row.student} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
              <div className="min-w-0 flex-1 basis-40">
                <p className="truncate font-medium">{row.name}</p>
                <p className="text-xs text-muted-foreground">
                  {row.lastSeenAt ? t("lastSeen", { when: format.relativeTime(new Date(row.lastSeenAt)) }) : t("neverOpened")}
                </p>
              </div>
              <span className="w-24 text-xs text-muted-foreground">
                {t("coverage")}: {row.coverage === null ? t("na") : `${Math.round(row.coverage * 100)}%`}
              </span>
              <Badge variant={row.completed ? "success" : "muted"}>{row.completed ? t("completed") : t("notCompleted")}</Badge>
              {homework && (
                <Badge variant={TONE[row.homeworkState]}>
                  {t(`homework.${row.homeworkState}`)}
                  {row.submission?.score !== null && row.submission?.score !== undefined && row.submission.maxScore
                    ? ` · ${row.submission.score}/${row.submission.maxScore}`
                    : ""}
                </Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
