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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";

export const GROUP_COLORS = ["#2563eb", "#16a34a", "#d97706", "#dc2626", "#7c3aed", "#0891b2", "#db2777", "#475569"];

export function GroupDialog({
  trigger,
  initial,
  pending,
  error,
  onSubmit,
}: {
  trigger: React.ReactElement;
  initial?: { name: string; color?: string | null };
  pending: boolean;
  error?: string | null;
  onSubmit: (value: { name: string; color: string }, done: () => void) => void;
}) {
  const t = useTranslations("access");
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        {open && (
          <GroupForm
            initial={initial}
            pending={pending}
            error={error}
            onSubmit={(value) => onSubmit(value, () => setOpen(false))}
            submitLabel={initial ? t("save") : t("create")}
            title={initial ? initial.name : t("newGroup")}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function GroupForm({
  initial,
  pending,
  error,
  onSubmit,
  submitLabel,
  title,
}: {
  initial?: { name: string; color?: string | null };
  pending: boolean;
  error?: string | null;
  onSubmit: (value: { name: string; color: string }) => void;
  submitLabel: string;
  title: string;
}) {
  const t = useTranslations("access");
  const [name, setName] = useState(initial?.name ?? "");
  const [color, setColor] = useState(initial?.color ?? GROUP_COLORS[0]);

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) onSubmit({ name: name.trim(), color });
      }}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>

      <Field>
        <FieldLabel htmlFor="group-name">{t("groupName")}</FieldLabel>
        <Input
          id="group-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          autoFocus
          required
        />
      </Field>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{t("groupColor")}</legend>
        <div className="flex flex-wrap gap-2">
          {GROUP_COLORS.map((option) => (
            <label key={option} className="cursor-pointer">
              <input
                type="radio"
                name="group-color"
                className="peer sr-only"
                checked={color === option}
                onChange={() => setColor(option)}
              />
              <span
                className="block size-7 rounded-full ring-offset-2 ring-offset-background peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                style={{ backgroundColor: option }}
              />
            </label>
          ))}
        </div>
      </fieldset>

      {error && <FieldError>{error}</FieldError>}

      <DialogFooter>
        <DialogClose render={<Button variant="ghost" type="button" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={!name.trim() || pending}>
          {pending ? t("saving") : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
