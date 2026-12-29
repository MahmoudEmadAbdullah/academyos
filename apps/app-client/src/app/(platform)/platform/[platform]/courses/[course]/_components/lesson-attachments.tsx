"use client";

import { useTranslations } from "next-intl";
import { IconArrowDown, IconArrowUp, IconFileTypePdf, IconFiles, IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import type { Lesson } from "@/lib/types/platforms";

import { MediaPickerDialog } from "./media-picker-dialog";
import { LESSON_ATTACHMENTS_MAX } from "@academyos/constants";

export function LessonAttachments({
  lesson,
  editable,
  saving,
  onSave,
}: {
  lesson: Lesson;
  editable: boolean;
  saving: boolean;
  onSave: (ids: string[]) => void;
}) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");
  const ids = lesson.attachments.map((row) => row.media);

  const move = (index: number, step: -1 | 1) => {
    const next = [...ids];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onSave(next);
  };

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="flex items-center gap-2 font-semibold">
            <IconFiles className="size-4 text-primary" />
            {e("attachments")}
            {lesson.attachments.length > 0 && (
              <span className="text-xs font-normal text-muted-foreground tabular-nums">
                {lesson.attachments.length}/{LESSON_ATTACHMENTS_MAX}
              </span>
            )}
          </h3>
          <p className="text-xs text-muted-foreground">{e("attachmentsHint")}</p>
        </div>
        {editable && lesson.attachments.length < LESSON_ATTACHMENTS_MAX && (
          <MediaPickerDialog
            kind="DOCUMENT"
            label={e("addAttachment")}
            disabled={saving}
            onPick={(media) => {
              if (!ids.includes(media._id)) onSave([...ids, media._id]);
            }}
          />
        )}
      </div>

      {lesson.attachments.length ? (
        <ul className="divide-y rounded-xl border">
          {lesson.attachments.map((row, index) => (
            <li key={row._id} className="flex items-center gap-3 px-3 py-2.5 text-sm">
              <IconFileTypePdf className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate" dir="auto">
                {row.title}
              </span>
              {editable && (
                <span className="flex shrink-0 items-center">
                  <Button variant="ghost" size="icon-sm" disabled={saving || index === 0} onClick={() => move(index, -1)} aria-label={e("moveUp")}>
                    <IconArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    disabled={saving || index === lesson.attachments.length - 1}
                    onClick={() => move(index, 1)}
                    aria-label={e("moveDown")}
                  >
                    <IconArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    disabled={saving}
                    onClick={() => onSave(ids.filter((id) => id !== row.media))}
                    aria-label={t("removeMedia")}
                  >
                    <IconX />
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{e("noAttachments")}</p>
      )}
    </section>
  );
}
