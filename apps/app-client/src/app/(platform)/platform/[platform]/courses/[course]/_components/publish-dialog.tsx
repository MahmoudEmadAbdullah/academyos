"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconAlertTriangle, IconCircleCheck, IconCircleX } from "@easy-edu/icons";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import type { Course, Lesson } from "@/lib/types/platforms";

export function PublishDialog({
  course,
  lessons,
  pending,
  error,
  onPublish,
}: {
  course: Course;
  lessons: Lesson[];
  pending: boolean;
  error?: string | null;
  onPublish: (publish: boolean) => void;
}) {
  const t = useTranslations("courses");
  const [open, setOpen] = useState(false);
  const published = course.status === "PUBLISHED";

  const required = [
    { label: t("checkAccess"), ok: Boolean(course.access) },
    { label: t("checkLesson"), ok: lessons.some((lesson) => lesson.ready) },
  ];
  const optional = [
    { label: t("checkCover"), ok: Boolean(course.cover) },
    { label: t("checkDescription"), ok: Boolean(course.description?.trim()) },
  ];
  const ready = required.every((item) => item.ok);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        disabled={pending}
        render={<Button variant={published ? "outline" : "default"} className="font-semibold" />}
      >
        {pending ? t("publishing") : published ? t("unpublish") : t("publish")}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{published ? t("unpublish") : t("publishTitle")}</DialogTitle>
          <DialogDescription>{published ? t("unpublishBody") : t("publishBody")}</DialogDescription>
        </DialogHeader>

        {!published && (
          <ul className="space-y-1.5 rounded-lg border p-3 text-sm">
            {required.map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                {item.ok ? (
                  <IconCircleCheck className="size-4 shrink-0 text-success" />
                ) : (
                  <IconCircleX className="size-4 shrink-0 text-destructive" />
                )}
                <span className={cn(!item.ok && "font-medium")}>{item.label}</span>
              </li>
            ))}
            {optional.map((item) => (
              <li key={item.label} className="flex items-center gap-2 text-muted-foreground">
                {item.ok ? (
                  <IconCircleCheck className="size-4 shrink-0 text-success" />
                ) : (
                  <IconAlertTriangle className="size-4 shrink-0 text-warning" />
                )}
                <span>
                  {item.label} <span className="text-xs">({t("optional")})</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {error && <FieldError>{error}</FieldError>}

        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>{t("cancel")}</DialogClose>
          <Button
            variant={published ? "destructive" : "default"}
            disabled={pending || (!published && !ready)}
            onClick={() => {
              setOpen(false);
              onPublish(!published);
            }}
          >
            {published ? t("unpublish") : t("publish")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
