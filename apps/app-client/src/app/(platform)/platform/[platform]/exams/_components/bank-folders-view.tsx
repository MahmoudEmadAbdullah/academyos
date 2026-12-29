"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconBooks, IconFolder, IconFolderPlus, IconSchool } from "@easy-edu/icons";
import { useFormatter, useTranslations } from "next-intl";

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
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import SAVE_QUESTION_BANK_FOLDER from "../_graphql/mutations/save-question-bank-folder";
import type { BankFolder } from "../_hooks/types";
import { useBankFolders } from "../_hooks/use-bank-folders";
import { useExamAction } from "../_hooks/use-exam-action";

export function BankFoldersView() {
  const t = useTranslations("exams.folders");
  const format = useFormatter();
  const { subdomain, can, scoped } = usePlatform();
  const folders = useBankFolders();
  const [creating, setCreating] = useState(false);
  const editable = can("PLATFORM_EXAMS_WRITE");

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {editable && (
          <Button onClick={() => setCreating(true)}>
            <IconFolderPlus data-icon="inline-start" />
            {t("new")}
          </Button>
        )}
      </header>

      {folders.isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : folders.error ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{folders.error.message}</p>
      ) : !folders.data?.length ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed bg-card py-16 text-center">
          <IconFolder className="size-9 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{t("emptyTitle")}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t("emptyHint")}</p>
          {editable && (
            <Button className="mt-2" onClick={() => setCreating(true)}>
              <IconFolderPlus data-icon="inline-start" />
              {t("new")}
            </Button>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {folders.data.map((folder) => (
            <li key={folder._id}>
              <FolderCard folder={folder} href={platformHref(subdomain, `/exams/banks/folders/${folder._id}`)} format={format} />
            </li>
          ))}
        </ul>
      )}

      {creating && <FolderDialog open onOpenChange={setCreating} existing={folders.data ?? []} scoped={scoped} />}
    </div>
  );
}

function FolderCard({ folder, href, format }: { folder: BankFolder; href: string; format: ReturnType<typeof useFormatter> }) {
  const t = useTranslations("exams.folders");
  const coverage = folder.lessonsTotal ? folder.lessonsCovered / folder.lessonsTotal : null;
  return (
    <Link
      href={href}
      className="group flex h-full flex-col rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
    >
      <span className="flex items-start gap-3">
        {folder.course ? (
          <IconSchool className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
        ) : (
          <IconFolder className="mt-0.5 size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold group-hover:text-primary">{folder.name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {folder.course ? (folder.courseTitle && folder.courseTitle !== folder.name ? t("linkedCourse", { course: folder.courseTitle }) : t("courseFolder")) : t("general")}
          </span>
        </span>
      </span>

      <span className="mt-4 grid grid-cols-3 gap-2">
        <Metric label={t("banks")} value={format.number(folder.banks)} />
        <Metric label={t("questions")} value={format.number(folder.questions)} />
        <Metric label={t("practice")} value={format.number(folder.practice)} />
      </span>

      {coverage !== null && (
        <span className="mt-4 block">
          <span className="flex items-baseline justify-between text-xs text-muted-foreground">
            <span>{t("coverage")}</span>
            <span className="tabular-nums">{t("coverageValue", { covered: folder.lessonsCovered, total: folder.lessonsTotal })}</span>
          </span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round(coverage * 100)}%` }} />
          </span>
        </span>
      )}

      <span className="mt-auto flex items-center gap-1.5 pt-4 text-xs font-medium text-primary">
        <IconBooks className="size-4" aria-hidden="true" />
        {t("open")}
      </span>
    </Link>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <span className="rounded-xl bg-muted/50 px-2.5 py-2">
      <span className="block text-lg font-bold leading-tight tabular-nums">{value}</span>
      <span className="block truncate text-[11px] text-muted-foreground">{label}</span>
    </span>
  );
}

export function FolderDialog({
  open,
  onOpenChange,
  existing,
  scoped,
  folder,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existing: BankFolder[];
  scoped: boolean;
  folder?: BankFolder;
}) {
  const t = useTranslations("exams.folders");
  const tExams = useTranslations("exams");
  const router = useRouter();
  const { subdomain } = usePlatform();
  const courses = usePlatformCourses({ limit: 100 });
  const save = useExamAction(SAVE_QUESTION_BANK_FOLDER, ["question-banks"]);
  const [course, setCourse] = useState("");
  const [name, setName] = useState(folder?.name ?? "");
  const [description, setDescription] = useState(folder?.description ?? "");

  const taken = new Set(existing.map((item) => item.course).filter(Boolean));
  const options = (courses.data?.data ?? []).filter((item) => !taken.has(item._id));
  const courseName = options.find((item) => item._id === course)?.title ?? "";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      folder
        ? { input: { folder: folder._id, name: name.trim(), description: description.trim() || null } }
        : { input: { course: course || null, name: (name.trim() || courseName).trim(), description: description.trim() || null } },
      {
        onSuccess: (result) => {
          onOpenChange(false);
          if (!folder && result.id) router.push(platformHref(subdomain, `/exams/banks/folders/${result.id}`));
        },
      },
    );
  };
  const valid = folder ? name.trim().length > 0 : Boolean(course) || (!scoped && name.trim().length > 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>{folder ? t("edit") : t("new")}</DialogTitle>
            <DialogDescription>{folder ? t("editHint") : t("newHint")}</DialogDescription>
          </DialogHeader>
          {!folder && (
            <Field>
              <FieldLabel htmlFor="folder-course">{t("course")}</FieldLabel>
              <NativeSelect id="folder-course" value={course} onChange={(event) => setCourse(event.target.value)}>
                <option value="">{scoped ? t("chooseCourse") : t("noCourse")}</option>
                {options.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.title}
                  </option>
                ))}
              </NativeSelect>
              <FieldDescription>{t("courseHint")}</FieldDescription>
            </Field>
          )}
          <Field>
            <FieldLabel htmlFor="folder-name">{t("name")}</FieldLabel>
            <Input id="folder-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={courseName || t("namePlaceholder")} maxLength={120} />
          </Field>
          <Field>
            <FieldLabel htmlFor="folder-description">{t("description")}</FieldLabel>
            <Input id="folder-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} />
            {save.error && <FieldError>{save.error.message}</FieldError>}
          </Field>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{tExams("cancel")}</DialogClose>
            <Button type="submit" disabled={save.isPending || !valid}>
              {save.isPending ? tExams("saving") : folder ? tExams("save") : tExams("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
