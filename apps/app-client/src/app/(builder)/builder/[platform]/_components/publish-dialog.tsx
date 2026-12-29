"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconFileText, IconUpload } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ThemePage } from "@/lib/types/platforms";

interface Props {
  pages: ThemePage[];
  disabled: boolean;
  publishing: boolean;
  onPublish: () => void;
}

export function PublishDialog({ pages, disabled, publishing, onPublish }: Props) {
  const t = useTranslations("theme");
  const [open, setOpen] = useState(false);

  const changed = pages.filter((page) => page.state === "DRAFT");

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={disabled || publishing}
        render={
          <Button className="h-9 gap-2 rounded-xl border-0 bg-gradient-to-l from-[var(--blue-600)] to-[#6D5BFF] px-4 text-sm font-semibold text-white shadow-md shadow-primary/25 hover:brightness-110 disabled:shadow-none" />
        }
      >
        <IconUpload className="size-4" aria-hidden="true" />
        {publishing ? t("publishing") : t("publish")}
        {!publishing && !disabled && changed.length > 0 && (
          <span title={t("changedPages")} className="rounded-full bg-white/22 px-2 py-px text-[11px] font-medium tabular-nums">
            {changed.length}
          </span>
        )}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("publishTitle")}</DialogTitle>
          <DialogDescription>{t("publishBody")}</DialogDescription>
        </DialogHeader>

        {changed.length > 0 ? (
          <div className="flex flex-col gap-1">
            <p className="text-xs font-medium text-muted-foreground">{t("changedPages")}</p>
            <ul className="flex flex-col gap-1 rounded-lg border p-2">
              {changed.map((page) => (
                <li key={page.key} className="flex items-center gap-2 px-1 py-0.5">
                  <IconFileText className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 truncate">{page.title}</span>
                  <span className="ms-auto shrink-0 font-mono text-xs text-muted-foreground" dir="ltr">
                    {page.slug}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="rounded-lg border p-3 text-muted-foreground">{t("settingsChanged")}</p>
        )}

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>{t("cancel")}</DialogClose>
          <Button
            className="font-semibold"
            disabled={publishing}
            onClick={() => {
              setOpen(false);
              onPublish();
            }}
          >
            {t("publish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
