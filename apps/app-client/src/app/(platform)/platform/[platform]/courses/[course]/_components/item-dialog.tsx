"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import type { LessonKind } from "@/lib/types/platforms";

export type ItemDialogMode =
  | { kind: "lesson"; parent: string | null }
  | { kind: "section"; parent: string | null }
  | { kind: "rename"; section: string; title: string };

export function ItemDialog({
  mode,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  mode: ItemDialogMode | null;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (value: { title: string; kind: LessonKind }) => void;
}) {
  return (
    <Dialog open={Boolean(mode)} onOpenChange={(open) => !open && onClose()}>
      {mode && (
        <ItemForm
          key={JSON.stringify(mode)}
          mode={mode}
          pending={pending}
          error={error}
          onSubmit={onSubmit}
        />
      )}
    </Dialog>
  );
}

function ItemForm({
  mode,
  pending,
  error,
  onSubmit,
}: {
  mode: ItemDialogMode;
  pending: boolean;
  error?: string | null;
  onSubmit: (value: { title: string; kind: LessonKind }) => void;
}) {
  const t = useTranslations("courses");
  const [title, setTitle] = useState(mode.kind === "rename" ? mode.title : "");
  const e = useTranslations("courses.editor");
  const kind: LessonKind = "TEXT";

  const heading =
    mode.kind === "lesson" ? t("newLessonTitle") : mode.kind === "section" ? t("newSectionTitle") : t("rename");

  return (
    <DialogContent>
      <form
        className="contents"
        onSubmit={(event) => {
          event.preventDefault();
          if (title.trim()) onSubmit({ title: title.trim(), kind });
        }}
      >
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
        </DialogHeader>

        <Field>
          <FieldLabel htmlFor="item-title">
            {mode.kind === "lesson" ? t("lessonTitle") : t("sectionTitle")}
          </FieldLabel>
          <Input
            id="item-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={150}
            autoFocus
            required
          />
        </Field>

        {mode.kind === "lesson" && <p className="text-xs text-muted-foreground">{e("newLessonHint")}</p>}

        {error && <FieldError>{error}</FieldError>}

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" type="button" />}>{t("cancel")}</DialogClose>
          <Button type="submit" disabled={!title.trim() || pending}>
            {pending ? t("saving") : mode.kind === "rename" ? t("save") : t("create")}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}
