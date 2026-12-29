"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconCheck, IconInfoCircle, IconLoader2 } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import type { Lesson } from "@/lib/types/platforms";

import type { LessonUpdate } from "../_hooks/use-course-editor";
import { useLessonMedia } from "../_hooks/use-lesson-media";
import { LessonCheckpoints } from "./lesson-checkpoints";
import { LessonKindIcon } from "./lesson-kind-icon";
import { MediaPickerDialog } from "./media-picker-dialog";
import { LessonAttachments } from "./lesson-attachments";

interface Props {
  lesson: Lesson;
  editable: boolean;
  saving: boolean;
  error?: string | null;
  onSave: (update: LessonUpdate) => void;
}

export function LessonPanel({ lesson, editable, saving, error, onSave }: Props) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");

  const [title, setTitle] = useState(lesson.title);
  const [body, setBody] = useState(lesson.body ?? "");

  const media = useLessonMedia(lesson.media);
  const stream = media.data?.stream ?? null;

  const dirty = title.trim() !== lesson.title || body !== (lesson.body ?? "");
  const mainKind = lesson.kind === "FILE" ? "FILE" : "VIDEO";

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <LessonKindIcon kind={mainKind} className="size-4 text-primary" />
            {mainKind === "VIDEO" ? t("video") : t("file")}
            {mainKind === "VIDEO" && !lesson.media && <span className="text-xs font-normal text-muted-foreground">{t("optional")}</span>}
          </h3>
          {editable && lesson.media && (
            <div className="flex gap-2">
              <MediaPickerDialog
                kind={mainKind === "VIDEO" ? "VIDEO" : "DOCUMENT"}
                label={t("changeMedia")}
                disabled={saving}
                onPick={(media) => onSave({ media: media._id })}
              />
              <Button variant="ghost" size="sm" disabled={saving} onClick={() => onSave({ media: null })}>
                {t("removeMedia")}
              </Button>
            </div>
          )}
        </div>

        {lesson.media ? (
          <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-4">
            <LessonKindIcon kind={mainKind} className="mt-0.5 size-5 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 space-y-1">
              <span className="block truncate text-sm font-medium" dir="auto">
                {media.data?.file ?? t("mediaAttached")}
              </span>
              {stream?.status === "PROCESSING" && (
                <span className="flex items-center gap-1.5 text-xs text-warning">
                  <IconLoader2 className="size-3.5 animate-spin" />
                  {t("streamProcessing")}
                </span>
              )}
              {stream?.status === "READY" && (
                <span className="flex items-center gap-1.5 text-xs text-success">
                  <IconCheck className="size-3.5" />
                  {t("streamReady", { qualities: stream.heights.map((height) => `${height}p`).join(" · ") })}
                </span>
              )}
              {stream?.status === "FAILED" && (
                <span className="flex items-start gap-1.5 text-xs text-destructive">
                  <IconAlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{t("streamFailed", { reason: stream.error ?? "—" })}</span>
                </span>
              )}
            </span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-8 text-center">
            <LessonKindIcon kind={mainKind} className="size-8 text-primary" />
            <p className="max-w-sm text-sm text-muted-foreground">{mainKind === "VIDEO" ? e("noVideo") : e("noFile")}</p>
            {editable && (
              <MediaPickerDialog
                kind={mainKind === "VIDEO" ? "VIDEO" : "DOCUMENT"}
                label={mainKind === "VIDEO" ? e("addVideo") : t("chooseMedia")}
                disabled={saving}
                onPick={(media) => onSave({ media: media._id })}
              />
            )}
          </div>
        )}

        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <IconInfoCircle className="mt-0.5 size-3.5 shrink-0" />
          {mainKind === "VIDEO" ? t("protectedVideoHint") : t("protectedFileHint")}
        </p>
      </section>

      <LessonAttachments lesson={lesson} editable={editable} saving={saving} onSave={(ids) => onSave({ attachments: ids })} />

      <form
        className="space-y-4 rounded-2xl border bg-card p-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ title: title.trim(), body: body.trim() ? body : null });
        }}
      >
        <h3 className="font-semibold">{e("textDetails")}</h3>
        <Field>
          <FieldLabel htmlFor="lesson-title">{t("lessonTitle")}</FieldLabel>
          <Input
            id="lesson-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            disabled={!editable}
            required
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="lesson-body">{e("textLabel")}</FieldLabel>
          <Textarea
            id="lesson-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={lesson.media || lesson.attachments.length ? 6 : 12}
            disabled={!editable}
          />
          <FieldDescription>{e("textHint")}</FieldDescription>
        </Field>

        {error && <FieldError>{error}</FieldError>}

        {editable && (
          <div className="flex items-center justify-end gap-3 border-t pt-4">
            {dirty && <span className="text-xs text-warning">{e("unsaved")}</span>}
            <Button type="submit" disabled={!dirty || !title.trim() || saving}>
              {saving ? t("saving") : t("save")}
            </Button>
          </div>
        )}
      </form>

      {lesson.kind === "VIDEO" && lesson.media && (
        <div className="rounded-2xl border bg-card p-2 [&>section]:border-0">
          <LessonCheckpoints
            key={JSON.stringify(lesson.checkpoints ?? [])}
            lesson={lesson}
            editable={editable}
            saving={saving}
            error={error}
            onSave={(checkpoints) => onSave({ checkpoints })}
          />
        </div>
      )}

      <label className="flex items-start justify-between gap-4 rounded-2xl border bg-card p-5">
        <span className="space-y-0.5">
          <span className="block text-sm font-semibold">{t("preview")}</span>
          <span className="block text-xs text-muted-foreground">{t("previewHint")}</span>
        </span>
        <Switch
          checked={lesson.preview}
          disabled={!editable || saving}
          onCheckedChange={(checked) => onSave({ preview: checked })}
        />
      </label>
    </div>
  );
}
