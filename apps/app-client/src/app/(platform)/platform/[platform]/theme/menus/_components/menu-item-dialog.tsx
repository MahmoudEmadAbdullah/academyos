"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconBook2, IconExternalLink, IconFileText, IconHome, IconLink, IconSchool, IconUserCircle } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";

import type { MenuItemType, MenuNode, MenuTargets } from "../_hooks/use-menus";

export const ITEM_TYPES: { type: MenuItemType; icon: typeof IconHome }[] = [
  { type: "COURSES", icon: IconSchool },
  { type: "COURSE", icon: IconBook2 },
  { type: "PAGE", icon: IconFileText },
  { type: "HOME", icon: IconHome },
  { type: "ACCOUNT", icon: IconUserCircle },
  { type: "URL", icon: IconLink },
];

export function MenuItemDialog({
  open,
  initial,
  targets,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial: MenuNode | null;
  targets?: MenuTargets;
  onClose: () => void;
  onSubmit: (item: MenuNode) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {open && <ItemForm initial={initial} targets={targets} onSubmit={onSubmit} />}
      </DialogContent>
    </Dialog>
  );
}

function ItemForm({
  initial,
  targets,
  onSubmit,
}: {
  initial: MenuNode | null;
  targets?: MenuTargets;
  onSubmit: (item: MenuNode) => void;
}) {
  const t = useTranslations("menus");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [type, setType] = useState<MenuItemType>(initial?.type ?? "PAGE");
  const [value, setValue] = useState(initial?.value ?? "");
  const [newTab, setNewTab] = useState(initial?.newTab ?? false);

  const needsValue = type === "COURSE" || type === "PAGE" || type === "URL";
  const urlOk = type !== "URL" || /^(https?:\/\/|\/|#|mailto:|tel:)/.test(value.trim());
  const valid = title.trim() && (!needsValue || (value.trim() && urlOk));

  const pickTarget = (next: string, label?: string) => {
    setValue(next);
    if (!title.trim() && label) setTitle(label);
  };

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        onSubmit({
          id: initial?.id ?? `new_${crypto.randomUUID()}`,
          title: title.trim(),
          type,
          value: needsValue ? value.trim() : null,
          newTab: type === "URL" && newTab,
          children: initial?.children ?? [],
        });
      }}
    >
      <DialogHeader>
        <DialogTitle>{initial ? t("editItem") : t("newItem")}</DialogTitle>
      </DialogHeader>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t("itemType")}>
        {ITEM_TYPES.map(({ type: option, icon: Icon }) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={type === option}
            onClick={() => {
              setType(option);
              setValue("");
            }}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition-colors hover:border-primary/40",
              type === option && "border-primary bg-primary/5 text-primary ring-1 ring-primary",
            )}
          >
            <Icon className="size-5" />
            {t(`types.${option}`)}
          </button>
        ))}
      </div>

      {type === "COURSE" && (
        <Field>
          <FieldLabel htmlFor="item-course">{t("course")}</FieldLabel>
          <NativeSelect
            id="item-course"
            required
            value={value}
            onChange={(event) => pickTarget(event.target.value, targets?.courses.find((course) => course._id === event.target.value)?.title)}
          >
            <option value="" disabled>
              {t("chooseCourse")}
            </option>
            {targets?.courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.title}
                {course.status === "DRAFT" ? ` — ${t("draft")}` : ""}
              </option>
            ))}
          </NativeSelect>
          <FieldDescription>{t("courseHint")}</FieldDescription>
        </Field>
      )}

      {type === "PAGE" && (
        <Field>
          <FieldLabel htmlFor="item-page">{t("page")}</FieldLabel>
          <NativeSelect
            id="item-page"
            required
            value={value}
            onChange={(event) => pickTarget(event.target.value, targets?.pages.find((page) => page.key === event.target.value)?.title)}
          >
            <option value="" disabled>
              {t("choosePage")}
            </option>
            {targets?.pages.map((page) => (
              <option key={page.key} value={page.key}>
                {page.title} ({page.slug})
              </option>
            ))}
          </NativeSelect>
        </Field>
      )}

      {type === "URL" && (
        <>
          <Field>
            <FieldLabel htmlFor="item-url">{t("url")}</FieldLabel>
            <Input id="item-url" dir="ltr" required value={value} placeholder="https://… أو /path" onChange={(event) => setValue(event.target.value)} />
            {!urlOk && value && <FieldDescription className="text-destructive">{t("urlInvalid")}</FieldDescription>}
          </Field>
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3 text-sm">
            <span className="flex items-center gap-2">
              <IconExternalLink className="size-4 text-muted-foreground" />
              {t("newTab")}
            </span>
            <Switch checked={newTab} onCheckedChange={setNewTab} />
          </label>
        </>
      )}

      <Field>
        <FieldLabel htmlFor="item-title">{t("itemTitle")}</FieldLabel>
        <Input id="item-title" required maxLength={60} value={title} onChange={(event) => setTitle(event.target.value)} />
      </Field>

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
        <Button type="submit" disabled={!valid}>
          {initial ? t("save") : t("add")}
        </Button>
      </DialogFooter>
    </form>
  );
}
