"use client";

import { useState } from "react";
import { IconPhotoSearch, IconTrash } from "@easy-edu/icons";
import { useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import {
  INSTRUCTOR_LIMITS,
  type Instructor,
  type SaveInstructorInput,
} from "../../_hooks/use-instructors";
import { MediaPickerDialog } from "../../[course]/_components/media-picker-dialog";
import { InstructorFace } from "./instructor-face";

type Draft = {
  name: string;
  title: string;
  bio: string;
  subjects: string;
  slug: string;
  photo: string | null;
  photoUrl: string | null;
  visible: boolean;
};

const toDraft = (initial: Instructor | null): Draft => ({
  name: initial?.name ?? "",
  title: initial?.title ?? "",
  bio: initial?.bio ?? "",
  subjects: (initial?.subjects ?? []).join("، "),
  slug: initial?.slug ?? "",
  photo: initial?.photo ?? null,
  photoUrl: initial?.photoUrl ?? null,
  visible: initial?.visible ?? true,
});

const splitSubjects = (value: string) =>
  value
    .split(/[،,]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, INSTRUCTOR_LIMITS.subjects);

const INSTRUCTOR_PATH = "/instructors/";

export function InstructorDialog({
  open,
  initial,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: Instructor | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (input: SaveInstructorInput) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {open && (
          <InstructorForm
            key={initial?._id ?? "new"}
            initial={initial}
            pending={pending}
            error={error}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function InstructorForm({
  initial,
  pending,
  error,
  onSubmit,
}: {
  initial: Instructor | null;
  pending: boolean;
  error?: string;
  onSubmit: (input: SaveInstructorInput) => void;
}) {
  const t = useTranslations("instructors");
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const subjects = splitSubjects(draft.subjects);

  return (
    <>
      <DialogHeader className="border-b px-6 pt-5 pb-4">
        <DialogTitle className="text-lg font-semibold">
          {t(initial ? "editTitle" : "newTitle")}
        </DialogTitle>
        <DialogDescription>{t("dialogHint")}</DialogDescription>
      </DialogHeader>

      <form
        id="instructor-form"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.name.trim()) return;
          onSubmit({
            ...(initial
              ? { id: initial._id, slug: draft.slug.trim() || null }
              : {}),
            name: draft.name.trim(),
            title: draft.title.trim() || null,
            bio: draft.bio.trim() || null,
            photo: draft.photo,
            subjects,
            visible: draft.visible,
          });
        }}
      >
        <PhotoField
          name={draft.name}
          title={draft.title}
          photoUrl={draft.photoUrl}
          hasPhoto={Boolean(draft.photo)}
          onChange={(photo, photoUrl) =>
            setDraft((current) => ({ ...current, photo, photoUrl }))
          }
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="instructor-name">{t("name")}</FieldLabel>
            <Input
              id="instructor-name"
              value={draft.name}
              onChange={(event) => set("name", event.target.value)}
              maxLength={INSTRUCTOR_LIMITS.name}
              required
              autoFocus
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="instructor-title">{t("titleLabel")}</FieldLabel>
            <Input
              id="instructor-title"
              value={draft.title}
              placeholder={t("titlePlaceholder")}
              onChange={(event) => set("title", event.target.value)}
              maxLength={INSTRUCTOR_LIMITS.title}
            />
          </Field>
        </div>

        <Field>
          <div className="flex items-baseline justify-between gap-2">
            <FieldLabel htmlFor="instructor-bio">{t("bio")}</FieldLabel>
            <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
              {draft.bio.length}/{INSTRUCTOR_LIMITS.bio}
            </span>
          </div>
          <Textarea
            id="instructor-bio"
            value={draft.bio}
            rows={4}
            className="max-h-56 resize-y"
            placeholder={t("bioPlaceholder")}
            onChange={(event) => set("bio", event.target.value)}
            maxLength={INSTRUCTOR_LIMITS.bio}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="instructor-subjects">{t("subjects")}</FieldLabel>
          <Input
            id="instructor-subjects"
            value={draft.subjects}
            placeholder={t("subjectsPlaceholder")}
            onChange={(event) => set("subjects", event.target.value)}
          />
          {subjects.length ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {subjects.map((subject) => (
                <Badge key={subject} variant="muted">
                  {subject}
                </Badge>
              ))}
            </div>
          ) : (
            <FieldDescription>
              {t("subjectsHint", { max: INSTRUCTOR_LIMITS.subjects })}
            </FieldDescription>
          )}
        </Field>

        {initial && (
          <Field>
            <FieldLabel htmlFor="instructor-slug">{t("slug")}</FieldLabel>
            <div
              dir="ltr"
              className="flex items-stretch overflow-hidden rounded-md border bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
            >
              <span className="flex items-center border-e bg-muted/60 px-3 font-mono text-xs text-muted-foreground">
                {INSTRUCTOR_PATH}
              </span>
              <input
                id="instructor-slug"
                value={draft.slug}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-sm outline-none"
                onChange={(event) => set("slug", event.target.value.toLowerCase())}
                maxLength={INSTRUCTOR_LIMITS.slug}
              />
            </div>
            <FieldDescription>{t("slugHint")}</FieldDescription>
          </Field>
        )}

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
          <span className="space-y-0.5">
            <span className="block text-sm font-medium">{t("visible")}</span>
            <span className="block text-xs text-muted-foreground">
              {t("visibleHint")}
            </span>
          </span>
          <Switch
            checked={draft.visible}
            onCheckedChange={(checked) => set("visible", checked)}
          />
        </label>

        {error && <FieldError>{error}</FieldError>}
      </form>

      <DialogFooter className="border-t bg-muted/30 px-6 py-3">
        <DialogClose render={<Button variant="outline" type="button" />}>
          {t("cancel")}
        </DialogClose>
        <Button
          type="submit"
          form="instructor-form"
          className="min-w-28"
          disabled={pending || !draft.name.trim()}
        >
          {pending && <Spinner data-icon="inline-start" />}
          {t(initial ? "save" : "create")}
        </Button>
      </DialogFooter>
    </>
  );
}

function PhotoField({
  name,
  title,
  photoUrl,
  hasPhoto,
  onChange,
}: {
  name: string;
  title: string;
  photoUrl: string | null;
  hasPhoto: boolean;
  onChange: (photo: string | null, photoUrl: string | null) => void;
}) {
  const t = useTranslations("instructors");
  const tc = useTranslations("courses");
  const pick = (media: { scid: string; fileUrl?: string | null }) =>
    onChange(`media://${media.scid}`, media.fileUrl ?? null);

  return (
    <div className="flex flex-col gap-4 rounded-xl border bg-gradient-to-br from-primary/5 via-transparent to-transparent p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className="rounded-full bg-gradient-to-br from-primary to-primary/40 p-[3px]">
          <InstructorFace
            name={name}
            photoUrl={photoUrl}
            className="size-20 border-[3px] border-popover text-2xl"
          />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-base font-semibold">
            {name.trim() || t("previewName")}
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {title.trim() || t("previewTitle")}
          </p>
          <p className="pt-1 text-xs text-muted-foreground">{t("photoHint")}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <MediaPickerDialog
          kind="IMAGE"
          label={t(hasPhoto ? "replacePhoto" : "choosePhoto")}
          onPick={pick}
          trigger={<Button type="button" variant="outline" size="sm" />}
        >
          <IconPhotoSearch data-icon="inline-start" />
          {t(hasPhoto ? "replacePhoto" : "choosePhotoShort")}
        </MediaPickerDialog>
        {hasPhoto && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-destructive hover:text-destructive"
            aria-label={tc("removeMedia")}
            onClick={() => onChange(null, null)}
          >
            <IconTrash />
          </Button>
        )}
      </div>
    </div>
  );
}
