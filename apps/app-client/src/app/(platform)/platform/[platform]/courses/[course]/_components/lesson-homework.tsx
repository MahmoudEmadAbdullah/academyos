"use client";

import Link from "next/link";
import { useFormatter, useTranslations } from "next-intl";
import { IconClipboardCheck, IconPlus } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import type { Lesson } from "@/lib/types/platforms";
import { platformHref } from "@/lib/utils/platform-path";

import { useState } from "react";

import { CreateAssessmentDialog } from "../../../exams/_components/create-assessment-dialog";
import { useLessonHomework } from "../_hooks/use-lesson-homework";

export function LessonHomework({ lesson, courseId }: { lesson: Lesson; courseId: string }) {
  const t = useTranslations("courses.homework");
  const tExams = useTranslations("exams");
  const format = useFormatter();
  const { subdomain, can } = usePlatform();
  const list = useLessonHomework(lesson._id);
  const [creating, setCreating] = useState(false);
  const published = (list.data ?? []).find((exam) => exam.status !== "DRAFT");

  if (list.isPending) return <Skeleton className="h-32 rounded-xl" />;
  if (list.error) return <p className="text-sm text-destructive">{list.error.message}</p>;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t("intro")}</p>
      {(list.data ?? []).length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
          <IconClipboardCheck className="size-8 text-icon" aria-hidden="true" />
          <p className="max-w-sm text-sm text-muted-foreground">{t("empty")}</p>
        </div>
      ) : (
        <ul className="divide-y rounded-xl border">
          {(list.data ?? []).map((exam) => (
            <li key={exam._id}>
              <Link href={platformHref(subdomain, `/exams/${exam._id}`)} className="flex flex-wrap items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted/40">
                <span className="min-w-0 flex-1 truncate font-medium">{exam.title}</span>
                <Badge variant={exam.status === "OPEN" ? "success" : "muted"}>{tExams(`phase.${exam.status}`)}</Badge>
                <span className="text-xs text-muted-foreground">
                  {exam.closesAt ? t("due", { when: format.dateTime(new Date(exam.closesAt), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) }) : t("noDue")}
                  {t("sep")}
                  {t("submitted", { count: exam.counts.submitted })}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {published ? (
        <p className="text-xs text-muted-foreground">{t("linked")}</p>
      ) : (
        can("PLATFORM_EXAMS_WRITE") && (
          <Button onClick={() => setCreating(true)}>
            <IconPlus data-icon="inline-start" />
            {t("create")}
          </Button>
        )
      )}
      <CreateAssessmentDialog open={creating} onOpenChange={setCreating} preset={{ kind: "HOMEWORK", course: courseId, lessons: [lesson._id] }} />
    </div>
  );
}
