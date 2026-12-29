"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCheck, IconUsers, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import type { CheckpointStudentRow, Lesson } from "@/lib/types/platforms";

import { useCheckpointAnswers } from "../_hooks/use-checkpoint-answers";

const formatTime = (totalSec: number): string =>
  `${Math.floor(totalSec / 60)}:${String(Math.floor(totalSec % 60)).padStart(2, "0")}`;

export function CheckpointAnswersDialog({ lesson }: { lesson: Lesson }) {
  const t = useTranslations("courses");
  const [open, setOpen] = useState(false);
  const report = useCheckpointAnswers(lesson._id, open);

  const students = report.data ?? [];

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <IconUsers data-icon="inline-start" />
        {t("checkpointAnswers")}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("checkpointAnswersTitle", { lesson: lesson.title })}</DialogTitle>
          </DialogHeader>

          <div className="max-h-[65vh] space-y-3 overflow-y-auto">
            {report.isPending && <Skeleton className="h-24 rounded-lg" />}
            {report.error && <p className="text-sm text-destructive">{report.error.message}</p>}
            {report.data && !students.length && (
              <p className="text-sm text-muted-foreground">{t("checkpointAnswersEmpty")}</p>
            )}

            {students.map((row) => (
              <StudentAnswers key={row.student._id} row={row} lesson={lesson} />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function StudentAnswers({ row, lesson }: { row: CheckpointStudentRow; lesson: Lesson }) {
  const t = useTranslations("courses");
  const byCheckpoint = new Map(row.answers.map((answer) => [answer.checkpoint, answer]));
  const total = row.answers.reduce((sum, answer) => sum + answer.attempts, 0);

  return (
    <article className="space-y-2 rounded-lg border p-3">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <p className="font-medium">{row.student.name}</p>
        {row.student.phone && (
          <p data-num dir="ltr" className="text-xs text-muted-foreground">
            {row.student.phone}
          </p>
        )}
        <p className="ms-auto text-xs text-muted-foreground">{t("checkpointAttemptsTotal", { count: total })}</p>
      </header>

      <ul className="space-y-2">
        {lesson.checkpoints.map((checkpoint) => {
          const answer = byCheckpoint.get(checkpoint._id);

          return (
            <li key={checkpoint._id} className="space-y-1.5 rounded-md bg-muted/40 p-2.5">
              <div className="flex items-start gap-2 text-sm">
                <span data-num dir="ltr" className="mt-0.5 rounded bg-background px-1.5 py-0.5 text-xs">
                  {formatTime(checkpoint.atSec)}
                </span>
                <span className="min-w-0 flex-1" dir="auto">
                  {checkpoint.question}
                </span>
                <span
                  className={cn(
                    "shrink-0 text-xs",
                    answer?.passed ? "text-success" : answer ? "text-warning" : "text-muted-foreground",
                  )}
                >
                  {answer
                    ? t(answer.passed ? "checkpointPassedAfter" : "checkpointNotPassedAfter", { count: answer.attempts })
                    : t("checkpointNotReached")}
                </span>
              </div>

              {answer && answer.choices.length > 0 && (
                <ol className="flex flex-wrap gap-1.5">
                  {answer.choices.map((choice, index) => (
                    <li
                      key={index}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs",
                        choice.correct
                          ? "border-success/40 bg-success/10 text-success"
                          : "border-destructive/30 bg-destructive/5 text-destructive",
                      )}
                    >
                      {choice.correct ? <IconCheck className="size-3" /> : <IconX className="size-3" />}
                      <span dir="auto">{choice.text}</span>
                    </li>
                  ))}
                </ol>
              )}

              {answer && answer.attempts > answer.choices.length && (
                <p className="text-xs text-muted-foreground">
                  {t("checkpointChoicesMissing", { count: answer.attempts - answer.choices.length })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
