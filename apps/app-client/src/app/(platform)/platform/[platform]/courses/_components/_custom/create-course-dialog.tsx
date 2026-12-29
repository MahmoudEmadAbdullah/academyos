"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { IconPlus } from "@easy-edu/icons";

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
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { useCreateCourse } from "../../_hooks/use-platform-courses";
import { InstructorSelect } from "../instructors/instructor-select";

export function CreateCourseDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
  folder,
}: {
  trigger?: (open: () => void) => React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  folder?: { id: string; name: string } | null;
} = {}) {
  const t = useTranslations("courses");
  const router = useRouter();
  const { subdomain } = usePlatform();
  const create = useCreateCourse();

  const [ownOpen, setOwnOpen] = useState(false);
  const controlled = controlledOpen !== undefined;
  const open = controlled ? controlledOpen : ownOpen;
  const setOpen = (next: boolean) => {
    if (!controlled) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const [title, setTitle] = useState("");
  const [instructor, setInstructor] = useState("");

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !instructor) return;

    create.mutate(
      { title: title.trim(), instructor, ...(folder ? { categories: [folder.id] } : {}) },
      {
        onSuccess: (course) => {
          setOpen(false);
          setTitle("");
          setInstructor("");
          router.push(platformHref(subdomain, `/courses/${course._id}`));
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) create.reset();
      }}
    >
      {controlled ? null : trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <DialogTrigger render={<Button />}>
          <IconPlus data-icon="inline-start" />
          {t("newCourse")}
        </DialogTrigger>
      )}

      <DialogContent>
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>{t("newCourseTitle")}</DialogTitle>
            <DialogDescription>
              {folder ? t("newCourseInFolder", { folder: folder.name }) : t("newCourseHint")}
            </DialogDescription>
          </DialogHeader>

          <Field>
            <FieldLabel htmlFor="course-title">{t("courseTitle")}</FieldLabel>
            <Input
              id="course-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={150}
              autoFocus
              required
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="course-instructor">{t("instructor")}</FieldLabel>
            <InstructorSelect id="course-instructor" value={instructor} onChange={setInstructor} />
            <FieldDescription>{t("instructorHint")}</FieldDescription>
            {create.error && <FieldError>{create.error.message}</FieldError>}
          </Field>

          <DialogFooter>
            <DialogClose render={<Button variant="ghost" type="button" />}>{t("cancel")}</DialogClose>
            <Button type="submit" disabled={!title.trim() || !instructor || create.isPending}>
              {create.isPending ? t("creating") : t("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
