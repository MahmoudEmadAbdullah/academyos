"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPhotoSearch, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";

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
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import { CATEGORY_LIMITS, type CourseCategory, type SaveCategoryInput } from "../../_hooks/use-categories";
import { MediaPickerDialog } from "../../[course]/_components/media-picker-dialog";
import { CATEGORY_ICONS, CategoryIcon } from "./category-icons";

export type CategoryDialogTarget =
  | { mode: "new"; parent: string | null }
  | { mode: "edit"; category: CourseCategory };

type Draft = {
  name: string;
  shortName: string;
  description: string;
  parent: string | null;
  icon: string | null;
  cover: string | null;
  coverUrl: string | null;
  slug: string;
  hidden: boolean;
};

const CATEGORY_PATH = "/courses?category=";

export function CategoryDialog({
  target,
  roots,
  parentLocked,
  labels,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  target: CategoryDialogTarget | null;
  roots: CourseCategory[];
  parentLocked: boolean;
  labels: { one: string; two: string };
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (input: SaveCategoryInput) => void;
}) {
  return (
    <Dialog open={target !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-2xl">
        {target && (
          <CategoryForm
            key={target.mode === "edit" ? target.category._id : `new:${target.parent ?? "root"}`}
            target={target}
            roots={roots}
            parentLocked={parentLocked}
            labels={labels}
            pending={pending}
            error={error}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  target,
  roots,
  parentLocked,
  labels,
  pending,
  error,
  onSubmit,
}: {
  target: CategoryDialogTarget;
  roots: CourseCategory[];
  parentLocked: boolean;
  labels: { one: string; two: string };
  pending: boolean;
  error?: string;
  onSubmit: (input: SaveCategoryInput) => void;
}) {
  const t = useTranslations("categories");
  const tc = useTranslations("courses");
  const initial = target.mode === "edit" ? target.category : null;
  const [draft, setDraft] = useState<Draft>(() => ({
    name: initial?.name ?? "",
    shortName: initial?.shortName ?? "",
    description: initial?.description ?? "",
    parent: initial ? initial.parent : target.mode === "new" ? target.parent : null,
    icon: initial?.icon ?? null,
    cover: initial?.cover ?? null,
    coverUrl: initial?.coverUrl ?? null,
    slug: initial?.slug ?? "",
    hidden: initial?.hidden ?? false,
  }));
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const parentOptions = roots.filter((root) => root._id !== initial?._id);
  const levelLabel = draft.parent ? labels.two : labels.one;
  const parentName = roots.find((root) => root._id === draft.parent)?.name;

  const title =
    target.mode === "edit"
      ? t("dialog.editTitle", { label: levelLabel })
      : parentName
        ? t("dialog.newChildTitle", { label: labels.two, parent: parentName })
        : t("dialog.newTitle", { label: labels.one });

  return (
    <>
      <DialogHeader className="border-b px-6 pt-5 pb-4">
        <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
        <DialogDescription>{t("dialog.hint")}</DialogDescription>
      </DialogHeader>

      <form
        id="category-form"
        className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.name.trim()) return;
          onSubmit({
            ...(initial ? { id: initial._id, slug: draft.slug.trim() || null } : {}),
            parent: draft.parent,
            name: draft.name.trim(),
            shortName: draft.shortName.trim() || null,
            description: draft.description.trim() || null,
            icon: draft.icon,
            cover: draft.cover,
            hidden: draft.hidden,
          });
        }}
      >
        <div className="flex flex-col gap-4 rounded-xl border bg-gradient-to-br from-primary/5 via-transparent to-transparent p-4 sm:flex-row sm:items-center">
          <div className="relative h-20 w-full shrink-0 overflow-hidden rounded-lg border bg-muted/50 sm:w-32">
            {draft.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.coverUrl} alt="" className="size-full object-cover" />
            ) : (
              <div className="size-full bg-[repeating-linear-gradient(135deg,transparent_0_10px,color-mix(in_oklch,var(--primary)_10%,transparent)_10px_11px)] bg-gradient-to-br from-primary/20 to-primary/5" />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="flex flex-wrap items-center gap-2">
              <CategoryIcon icon={draft.icon} className="size-6 shrink-0 text-icon" />
              <span className="truncate text-base font-semibold">{draft.name.trim() || t("dialog.previewName")}</span>
              {draft.shortName.trim() && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{draft.shortName.trim()}</span>
              )}
            </p>
            <p className="line-clamp-2 text-sm text-muted-foreground">{draft.description.trim() || t("dialog.previewDescription")}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <MediaPickerDialog
                kind="IMAGE"
                label={t(draft.cover ? "dialog.replaceCover" : "dialog.chooseCover")}
                onPick={(media) => setDraft((current) => ({ ...current, cover: `media://${media.scid}`, coverUrl: media.fileUrl ?? null }))}
                trigger={<Button type="button" variant="outline" size="xs" />}
              >
                <IconPhotoSearch data-icon="inline-start" />
                {t(draft.cover ? "dialog.replaceCover" : "dialog.chooseCover")}
              </MediaPickerDialog>
              {draft.cover && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="text-destructive hover:text-destructive"
                  aria-label={tc("removeMedia")}
                  onClick={() => setDraft((current) => ({ ...current, cover: null, coverUrl: null }))}
                >
                  <IconTrash />
                </Button>
              )}
              <span className="text-xs text-muted-foreground">{t("dialog.coverHint")}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Field>
            <FieldLabel htmlFor="category-name">{t("dialog.name")}</FieldLabel>
            <Input
              id="category-name"
              value={draft.name}
              placeholder={t(draft.parent ? "dialog.namePlaceholderChild" : "dialog.namePlaceholder")}
              onChange={(event) => set("name", event.target.value)}
              maxLength={CATEGORY_LIMITS.name}
              required
              autoFocus
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="category-short">{t("dialog.shortName")}</FieldLabel>
            <Input
              id="category-short"
              value={draft.shortName}
              placeholder={t(draft.parent ? "dialog.shortPlaceholderChild" : "dialog.shortPlaceholder")}
              onChange={(event) => set("shortName", event.target.value)}
              maxLength={CATEGORY_LIMITS.shortName}
            />
          </Field>
        </div>
        <FieldDescription className="-mt-3">{t("dialog.shortHint")}</FieldDescription>

        <Field>
          <FieldLabel htmlFor="category-parent">{t("dialog.parent")}</FieldLabel>
          <NativeSelect
            id="category-parent"
            value={draft.parent ?? ""}
            disabled={parentLocked}
            onChange={(event) => set("parent", event.target.value || null)}
          >
            <option value="">{t("dialog.parentNone")}</option>
            {parentOptions.map((root) => (
              <option key={root._id} value={root._id}>
                {root.name}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription>
            {parentLocked ? t("dialog.parentLocked") : t("dialog.parentHint", { one: labels.one, two: labels.two })}
          </FieldDescription>
        </Field>

        <Field>
          <div className="flex items-baseline justify-between gap-2">
            <FieldLabel htmlFor="category-description">{t("dialog.description")}</FieldLabel>
            <span className="text-xs tabular-nums text-muted-foreground" dir="ltr">
              {draft.description.length}/{CATEGORY_LIMITS.description}
            </span>
          </div>
          <Input
            id="category-description"
            value={draft.description}
            placeholder={t("dialog.descriptionPlaceholder")}
            onChange={(event) => set("description", event.target.value)}
            maxLength={CATEGORY_LIMITS.description}
          />
        </Field>

        <Field>
          <FieldLabel>{t("dialog.icon")}</FieldLabel>
          <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-11" role="radiogroup" aria-label={t("dialog.icon")}>
            {CATEGORY_ICONS.map(({ key, icon: ItemIcon }) => {
              const on = draft.icon === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={t(`icons.${key}`)}
                  title={t(`icons.${key}`)}
                  onClick={() => set("icon", on ? null : key)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-lg border transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                    on ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  <ItemIcon className="size-[1.15rem]" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          <FieldDescription>{t("dialog.iconHint")}</FieldDescription>
        </Field>

        {initial && (
          <Field>
            <FieldLabel htmlFor="category-slug">{t("dialog.slug")}</FieldLabel>
            <div
              dir="ltr"
              className="flex items-stretch overflow-hidden rounded-md border bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
            >
              <span className="flex items-center border-e bg-muted/60 px-3 font-mono text-xs text-muted-foreground">{CATEGORY_PATH}</span>
              <input
                id="category-slug"
                value={draft.slug}
                className="min-w-0 flex-1 bg-transparent px-3 py-2 font-mono text-sm outline-none"
                onChange={(event) => set("slug", event.target.value.toLowerCase())}
                maxLength={CATEGORY_LIMITS.slug}
              />
            </div>
            <FieldDescription>{t("dialog.slugHint")}</FieldDescription>
          </Field>
        )}

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border bg-muted/30 p-4 transition-colors hover:bg-muted/50">
          <span className="space-y-0.5">
            <span className="block text-sm font-medium">{t("dialog.visible")}</span>
            <span className="block text-xs text-muted-foreground">{t("dialog.visibleHint")}</span>
          </span>
          <Switch checked={!draft.hidden} onCheckedChange={(checked) => set("hidden", !checked)} />
        </label>

        {error && <FieldError>{error}</FieldError>}
      </form>

      <DialogFooter className="border-t bg-muted/30 px-6 py-3">
        <DialogClose render={<Button variant="outline" type="button" />}>{t("cancel")}</DialogClose>
        <Button type="submit" form="category-form" className="min-w-28" disabled={pending || !draft.name.trim()}>
          {pending && <Spinner data-icon="inline-start" />}
          {initial ? t("save") : t("dialog.create")}
        </Button>
      </DialogFooter>
    </>
  );
}
