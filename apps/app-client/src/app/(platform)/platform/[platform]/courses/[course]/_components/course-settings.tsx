"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconCertificate, IconLock, IconPhoto, IconTrash, IconWorld } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { IconBadge } from "@/components/custom/icon-badge";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import type { Course, CourseAccess } from "@/lib/types/platforms";

import type { CourseUpdate } from "../_hooks/use-course-editor";
import { MediaPickerDialog } from "./media-picker-dialog";
import { CourseInstructors } from "./course-instructors";
import { CourseCategories } from "./course-categories";

interface Props {
  course: Course;
  editable: boolean;
  saving: boolean;
  error?: string | null;
  onSave: (update: CourseUpdate) => void;
  onDelete: () => void;
}

const ACCESS: CourseAccess[] = ["FREE", "PAID"];

export function CourseSettings({ course, editable, saving, error, onSave, onDelete }: Props) {
  const t = useTranslations("courses");
  const e = useTranslations("courses.editor");

  const initial = {
    title: course.title,
    slug: course.slug,
    description: course.description ?? "",
    cover: course.cover ?? null,
    access: course.access ?? null,
    certificate: course.certificate,
  };
  const [draft, setDraft] = useState(initial);
  const [coverPreview, setCoverPreview] = useState<string | null>(course.coverUrl ?? null);

  const set = <K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const changes: CourseUpdate = {};
  if (draft.title.trim() !== course.title) changes.title = draft.title.trim();
  if (draft.slug.trim() !== course.slug) changes.slug = draft.slug.trim();
  if (draft.description.trim() !== (course.description ?? "")) changes.description = draft.description.trim() || null;
  if (draft.cover !== (course.cover ?? null)) changes.cover = draft.cover;
  if (draft.access !== (course.access ?? null)) changes.access = draft.access;
  if (draft.certificate !== course.certificate) changes.certificate = draft.certificate;

  const dirty = Object.keys(changes).length > 0;

  return (
    <form
      className="space-y-5 pb-24"
      onSubmit={(event) => {
        event.preventDefault();
        if (dirty) onSave(changes);
      }}
    >
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card title={t("cover")} hint={t("coverHint")}>
            <div className="flex flex-col gap-4">
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border bg-muted">
                {draft.cover && coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverPreview} alt="" className="size-full object-cover" />
                ) : (
                  <div className="grid size-full place-items-center bg-gradient-to-br from-primary/15 via-primary/5 to-transparent">
                    <IconBadge icon={IconPhoto} size="lg" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{draft.cover ? e("coverSet") : t("noMedia")}</p>
                {editable && (
                  <div className="flex flex-wrap gap-2">
                    <MediaPickerDialog
                      kind="IMAGE"
                      label={draft.cover ? t("changeMedia") : t("chooseMedia")}
                      onPick={(media) => {
                        set("cover", `media://${media.scid}`);
                        setCoverPreview(media.fileUrl ?? null);
                      }}
                    />
                    {draft.cover && (
                      <Button variant="ghost" size="sm" type="button" onClick={() => set("cover", null)}>
                        {t("removeMedia")}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card title={e("organize")} hint={e("organizeHint")}>
            <CourseCategories courseId={course._id} value={course.categories ?? []} editable={editable} />
            <div className="border-t pt-5">
              <CourseInstructors courseId={course._id} value={course.instructors ?? []} editable={editable} />
            </div>
          </Card>

          {editable && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 p-5">
              <span className="space-y-0.5">
                <span className="block text-sm font-semibold">{t("deleteCourse")}</span>
                <span className="block text-xs text-muted-foreground">{e("deleteHint")}</span>
              </span>
              <Button type="button" variant="outline" className="text-destructive" onClick={onDelete}>
                <IconTrash data-icon="inline-start" />
                {t("deleteCourse")}
              </Button>
            </section>
          )}

        </div>
        <div className="min-w-0 space-y-5">
          <Card title={e("basics")} hint={e("basicsHint")}>
            <Field>
              <FieldLabel htmlFor="course-title">{t("courseTitle")}</FieldLabel>
              <Input
                id="course-title"
                value={draft.title}
                onChange={(event) => set("title", event.target.value)}
                maxLength={150}
                disabled={!editable}
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="course-slug">{t("slug")}</FieldLabel>
              <div className="flex items-center overflow-hidden rounded-lg border focus-within:ring-3 focus-within:ring-ring/50" dir="ltr">
                <span className="shrink-0 border-e bg-muted/60 px-3 py-2 font-mono text-xs text-muted-foreground">/courses/</span>
                <input
                  id="course-slug"
                  value={draft.slug}
                  onChange={(event) => set("slug", event.target.value.toLowerCase())}
                  maxLength={80}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-sm outline-none disabled:opacity-60"
                  disabled={!editable}
                  required
                />
              </div>
              <FieldDescription>{t("slugHint")}</FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="course-description">{t("courseDescription")}</FieldLabel>
              <Textarea
                id="course-description"
                value={draft.description}
                onChange={(event) => set("description", event.target.value)}
                rows={8}
                maxLength={5000}
                disabled={!editable}
              />
            </Field>
          </Card>

          <Card title={t("access")} hint={e("accessHint")}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ACCESS.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                    draft.access === option ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "hover:bg-muted/50",
                    !editable && "cursor-default opacity-70",
                  )}
                >
                  <input
                    type="radio"
                    name="course-access"
                    value={option}
                    checked={draft.access === option}
                    onChange={() => set("access", option)}
                    disabled={!editable}
                    className="sr-only"
                  />
                  <IconBadge icon={option === "FREE" ? IconWorld : IconLock} />
                  <span className="space-y-1">
                    <span className="block font-semibold">{t(`access${option}`)}</span>
                    <span className="block text-xs text-muted-foreground">{t(`access${option}Hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
            {!draft.access && <p className="text-xs text-warning">{t("accessUnset")}</p>}

            <label className="flex items-start justify-between gap-4 rounded-xl border p-4">
              <span className="flex items-start gap-3">
                <IconBadge icon={IconCertificate} />
                <span className="space-y-0.5">
                  <span className="block text-sm font-semibold">{t("certificate")}</span>
                  <span className="block text-xs text-muted-foreground">{t("certificateHint")}</span>
                </span>
              </span>
              <Switch checked={draft.certificate} disabled={!editable} onCheckedChange={(checked) => set("certificate", checked)} />
            </label>
          </Card>

        </div>
      </div>

      {editable && (dirty || error) && (
        <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border bg-card/95 p-3 shadow-lg backdrop-blur">
          <span className={cn("min-w-0 flex-1 text-sm", error ? "text-destructive" : "text-muted-foreground")}>
            {error ?? e("unsaved")}
          </span>
          <Button type="button" variant="ghost" disabled={saving} onClick={() => {
              setDraft(initial);
              setCoverPreview(course.coverUrl ?? null);
            }}>
            {e("discard")}
          </Button>
          <Button type="submit" disabled={!dirty || !draft.title.trim() || saving}>
            {saving ? t("saving") : t("save")}
          </Button>
        </div>
      )}
    </form>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5">
      <header className="space-y-0.5">
        <h3 className="font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </header>
      {children}
    </section>
  );
}
