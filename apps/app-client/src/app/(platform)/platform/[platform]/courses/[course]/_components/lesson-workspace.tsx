"use client";

import { useTranslations } from "next-intl";
import { IconChevronLeft, IconChevronRight, IconCheck, IconTrash } from "@easy-edu/icons";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import type { Lesson } from "@/lib/types/platforms";

import { LessonKindIcon } from "./lesson-kind-icon";

export function LessonWorkspace({
  lesson,
  number,
  total,
  onPrev,
  onNext,
  onDelete,
  editable,
  children,
}: {
  lesson: Lesson;
  number: number;
  total: number;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  onDelete: () => void;
  editable: boolean;
  children: React.ReactNode;
}) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");

  return (
    <div className="space-y-4">
      <header className="rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium tabular-nums">{e("lessonOf", { number, total })}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <LessonKindIcon kind={lesson.kind} className="size-3.5" />
            {t(`kind${lesson.kind}`)}
          </span>
          {lesson.ready ? (
            <Badge variant="success">
              <IconCheck />
              {t("ready")}
            </Badge>
          ) : (
            <Badge variant="warning" title={t("notReadyHint")}>
              {t("notReady")}
            </Badge>
          )}
          {lesson.preview && <Badge variant="outline">{t("preview")}</Badge>}

          <div className="ms-auto flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" disabled={!onPrev} onClick={onPrev ?? undefined} aria-label={e("prev")} title={e("prev")}>
              <IconChevronRight className="ltr:rotate-180" />
            </Button>
            <Button variant="ghost" size="icon-sm" disabled={!onNext} onClick={onNext ?? undefined} aria-label={e("next")} title={e("next")}>
              <IconChevronLeft className="ltr:rotate-180" />
            </Button>
            {editable && (
              <Button variant="ghost" size="icon-sm" className="text-destructive" onClick={onDelete} aria-label={t("delete")} title={t("delete")}>
                <IconTrash />
              </Button>
            )}
          </div>
        </div>
        <h2 className="mt-2 truncate text-lg font-semibold tracking-tight">{lesson.title}</h2>
      </header>

      {children}
    </div>
  );
}
