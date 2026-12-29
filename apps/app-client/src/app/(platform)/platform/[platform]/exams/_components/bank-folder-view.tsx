"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArrowRight, IconBooks, IconChevronLeft, IconPencil, IconPlus, IconSparkles, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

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
import { Field, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { platformHref } from "@/lib/utils/platform-path";

import CREATE_LESSON_BANKS from "../_graphql/mutations/create-lesson-banks";
import DELETE_QUESTION_BANK_FOLDER from "../_graphql/mutations/delete-question-bank-folder";
import SAVE_QUESTION_BANK from "../_graphql/mutations/save-question-bank";
import { QUESTION_TYPES, type QuestionBank } from "../_hooks/types";
import { type CurriculumUnit, useBankFolders, useCurriculum } from "../_hooks/use-bank-folders";
import { useExamAction } from "../_hooks/use-exam-action";
import { useQuestionBanks } from "../_hooks/use-question-banks";
import { FolderDialog } from "./bank-folders-view";
import { CreateAssessmentDialog } from "./create-assessment-dialog";

const TYPE_BAR: Record<string, string> = { MCQ: "bg-primary", TRUE_FALSE: "bg-teal-500", ESSAY: "bg-violet-500" };

export function BankFolderView({ folderId }: { folderId: string }) {
  const t = useTranslations("exams.folders");
  const format = useFormatter();
  const router = useRouter();
  const confirm = useConfirm();
  const { subdomain, can, scoped } = usePlatform();
  const editable = can("PLATFORM_EXAMS_WRITE");
  const folders = useBankFolders();
  const folder = folders.data?.find((item) => item._id === folderId);
  const banks = useQuestionBanks(undefined, folderId);
  const curriculum = useCurriculum(folder?.course);
  const createLessonBanks = useExamAction(CREATE_LESSON_BANKS, ["question-banks"]);
  const removeFolder = useExamAction(DELETE_QUESTION_BANK_FOLDER, ["question-banks"]);
  const [newBank, setNewBank] = useState<{ lessons: string[] } | null>(null);
  const [assessing, setAssessing] = useState<{ banks?: string[]; lessons?: string[] } | null>(null);
  const [editing, setEditing] = useState(false);

  if (folders.isPending) return <Skeleton className="h-96 rounded-2xl" />;
  if (!folder) return <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("notFound")}</p>;

  const list = banks.data ?? [];
  const bankHref = (bank: QuestionBank) => platformHref(subdomain, `/exams/banks/${bank._id}`);
  const banksOf = (lesson: string) => list.filter((bank) => bank.lessons.includes(lesson));
  const general = list.filter((bank) => bank.lessons.length === 0);
  const missing = curriculum.units.flatMap((unit) => unit.lessons).filter((lesson) => !banksOf(lesson._id).length);

  const fillMissing = async () => {
    if (!(await confirm({ title: t("fillTitle"), description: t("fillHint", { count: missing.length }), confirmLabel: t("fillConfirm") }))) return;
    createLessonBanks.mutate({ input: { folder: folderId, lessons: missing.map((lesson) => lesson._id) } });
  };
  const deleteFolder = async () => {
    if (!(await confirm({ title: t("deleteTitle"), description: t("deleteHint"), confirmLabel: t("delete"), destructive: true }))) return;
    removeFolder.mutate({ folder: folderId }, { onSuccess: () => router.push(platformHref(subdomain, "/exams/banks")) });
  };

  return (
    <div className="space-y-5">
      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href={platformHref(subdomain, "/exams/banks")} className="inline-flex items-center gap-1 hover:text-foreground">
          <IconArrowRight className="size-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
          {t("title")}
        </Link>
        <IconChevronLeft className="size-3.5 ltr:rotate-180" aria-hidden="true" />
        <span className="truncate text-foreground">{folder.name}</span>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5">
        <div className="min-w-0 space-y-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{folder.name}</h1>
          <p className="text-sm text-muted-foreground">
            {folder.course ? (folder.courseTitle && folder.courseTitle !== folder.name ? t("linkedCourse", { course: folder.courseTitle }) : t("courseFolder")) : t("general")}
            {t("sep")}
            {t("summary", { banks: folder.banks, questions: folder.questions })}
            {folder.lessonsTotal > 0 && (
              <>
                {t("sep")}
                {t("coverageValue", { covered: folder.lessonsCovered, total: folder.lessonsTotal })}
              </>
            )}
          </p>
          {folder.description && <p className="text-sm text-muted-foreground">{folder.description}</p>}
        </div>
        {editable && (
          <div className="flex flex-wrap gap-2">
            {folder.course && missing.length > 0 && (
              <Button variant="outline" onClick={fillMissing} disabled={createLessonBanks.isPending}>
                <IconSparkles data-icon="inline-start" />
                {t("fill", { count: missing.length })}
              </Button>
            )}
            <Button variant="outline" onClick={() => setNewBank({ lessons: [] })}>
              <IconPlus data-icon="inline-start" />
              {t("newBank")}
            </Button>
            {folder.course && <Button onClick={() => setAssessing({})}>{t("createAssessment")}</Button>}
            <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label={t("edit")}>
              <IconPencil />
            </Button>
            {folder.banks === 0 && (
              <Button variant="ghost" size="icon" onClick={deleteFolder} aria-label={t("delete")}>
                <IconTrash />
              </Button>
            )}
          </div>
        )}
      </header>

      {createLessonBanks.error && <p className="text-sm text-destructive">{createLessonBanks.error.message}</p>}

      {banks.isPending || (folder.course && curriculum.isPending) ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : (
        <>
          {folder.course &&
            curriculum.units.map((unit) => (
              <UnitBlock
                key={unit._id ?? "root"}
                unit={unit}
                banksOf={banksOf}
                bankHref={bankHref}
                editable={editable}
                creating={createLessonBanks.isPending}
                onCreate={(lesson) => createLessonBanks.mutate({ input: { folder: folderId, lessons: [lesson] } })}
                onAssess={(lessons) => setAssessing({ lessons })}
                format={format}
              />
            ))}

          {(general.length > 0 || !folder.course) && (
            <section className="overflow-hidden rounded-2xl border bg-card">
              <div className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
                <h2 className="text-sm font-semibold">{folder.course ? t("generalBanks") : t("allBanks")}</h2>
                <span className="text-xs text-muted-foreground">{folder.course ? t("generalBanksHint") : null}</span>
              </div>
              {general.length ? (
                <ul className="divide-y">
                  {general.map((bank) => (
                    <li key={bank._id}>
                      <BankRow bank={bank} href={bankHref(bank)} format={format} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-6 text-center text-sm text-muted-foreground">{t("noBanks")}</p>
              )}
            </section>
          )}

          {folder.course && !curriculum.units.length && <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("noLessons")}</p>}
        </>
      )}

      {newBank && <BankDialog folderId={folderId} units={curriculum.units} initialLessons={newBank.lessons} onClose={() => setNewBank(null)} />}
      {editing && <FolderDialog open onOpenChange={setEditing} existing={folders.data ?? []} scoped={scoped} folder={folder} />}
      <CreateAssessmentDialog
        open={Boolean(assessing)}
        onOpenChange={(value) => !value && setAssessing(null)}
        preset={assessing ? { kind: (assessing.lessons?.length ?? 0) > 1 ? "UNIT" : "QUIZ", course: folder.course, lessons: assessing.lessons, banks: assessing.banks } : undefined}
      />
    </div>
  );
}

function UnitBlock({
  unit,
  banksOf,
  bankHref,
  editable,
  creating,
  onCreate,
  onAssess,
  format,
}: {
  unit: CurriculumUnit;
  banksOf: (lesson: string) => QuestionBank[];
  bankHref: (bank: QuestionBank) => string;
  editable: boolean;
  creating: boolean;
  onCreate: (lesson: string) => void;
  onAssess: (lessons: string[]) => void;
  format: ReturnType<typeof useFormatter>;
}) {
  const t = useTranslations("exams.folders");
  const withBank = unit.lessons.filter((lesson) => banksOf(lesson._id).length).length;
  return (
    <section className="overflow-hidden rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{unit.title ?? t("rootLessons")}</h2>
          <p className="text-xs text-muted-foreground">{t("unitCoverage", { covered: withBank, total: unit.lessons.length })}</p>
        </div>
        {editable && withBank > 0 && (
          <Button size="sm" variant="outline" onClick={() => onAssess(unit.lessons.map((lesson) => lesson._id))}>
            {t("unitAssessment")}
          </Button>
        )}
      </div>
      <ul className="divide-y">
        {unit.lessons.map((lesson) => {
          const linked = banksOf(lesson._id);
          return (
            <li key={lesson._id}>
              {linked.length ? (
                linked.map((bank) => <BankRow key={bank._id} bank={bank} href={bankHref(bank)} format={format} lesson={{ number: lesson.number, title: lesson.title }} />)
              ) : (
                <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="w-6 shrink-0 text-xs text-muted-foreground tabular-nums">{format.number(lesson.number)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-muted-foreground">{lesson.title}</span>
                    <span className="block text-xs text-warning">{t("lessonNoBank")}</span>
                  </span>
                  {editable && (
                    <Button size="sm" variant="outline" disabled={creating} onClick={() => onCreate(lesson._id)}>
                      <IconPlus data-icon="inline-start" />
                      {t("createBank")}
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function BankRow({
  bank,
  href,
  format,
  lesson,
}: {
  bank: QuestionBank;
  href: string;
  format: ReturnType<typeof useFormatter>;
  lesson?: { number: number; title: string };
}) {
  const t = useTranslations("exams.folders");
  const tExams = useTranslations("exams");
  const typeCount = (type: string) => bank.slots.filter((slot) => slot.type === type).reduce((sum, slot) => sum + slot.count, 0);
  return (
    <Link href={href} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/40 md:grid-cols-[1.5rem_minmax(0,1.4fr)_minmax(0,1fr)_5rem_6rem]">
      <span className="text-xs text-muted-foreground tabular-nums">{lesson ? format.number(lesson.number) : <IconBooks className="size-4" aria-hidden="true" />}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold">{bank.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{lesson ? t("bankForLesson", { lesson: lesson.title }) : (bank.description ?? t("generalBank"))}</span>
      </span>
      <span className="col-span-3 col-start-2 min-w-0 md:col-span-1 md:col-start-auto">
        <span className="flex h-1.5 overflow-hidden rounded-full bg-muted">
          {QUESTION_TYPES.map((type) => (
            <span key={type} className={cn("h-full", TYPE_BAR[type])} style={{ width: bank.questions ? `${(typeCount(type) / bank.questions) * 100}%` : 0 }} />
          ))}
        </span>
        <span className="mt-1 block truncate text-[11px] text-muted-foreground">
          {QUESTION_TYPES.map((type) => `${format.number(typeCount(type))} ${tExams(`type.${type}`)}`).join(t("sep"))}
        </span>
      </span>
      <span className="row-start-1 text-end md:row-start-auto md:text-start">
        <span className="block text-base font-bold leading-tight tabular-nums">{format.number(bank.questions)}</span>
        <span className="block text-[11px] text-muted-foreground">{t("questions")}</span>
      </span>
      <span className="hidden md:block">{bank.practiceEnabled ? <Badge variant="success">{t("practiceOn")}</Badge> : <span className="text-xs text-muted-foreground">{t("practiceOff")}</span>}</span>
    </Link>
  );
}

function BankDialog({ folderId, units, initialLessons, onClose }: { folderId: string; units: CurriculumUnit[]; initialLessons: string[]; onClose: () => void }) {
  const t = useTranslations("exams.folders");
  const tExams = useTranslations("exams");
  const router = useRouter();
  const { subdomain } = usePlatform();
  const save = useExamAction(SAVE_QUESTION_BANK, ["question-banks"]);
  const [name, setName] = useState("");
  const [lessons, setLessons] = useState<string[]>(initialLessons);
  const title = new Map(units.flatMap((unit) => unit.lessons.map((lesson) => [lesson._id, lesson.title])));
  const suggested = lessons.length === 1 ? (title.get(lessons[0]) ?? "") : "";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      { input: { folder: folderId, name: (name.trim() || suggested).trim(), lessons } },
      { onSuccess: (result) => result.id && router.push(platformHref(subdomain, `/exams/banks/${result.id}`)) },
    );
  };

  return (
    <Dialog open onOpenChange={(value) => !value && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>{t("newBank")}</DialogTitle>
            <DialogDescription>{t("newBankHint")}</DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="bank-name">{tExams("banks.name")}</FieldLabel>
            <Input id="bank-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={suggested || t("bankNamePlaceholder")} maxLength={120} autoFocus />
          </Field>
          {units.length > 0 && (
            <Field>
              <FieldLabel>{t("bankLessons")}</FieldLabel>
              <div className="max-h-64 overflow-y-auto rounded-xl border">
                {units.map((unit) => (
                  <div key={unit._id ?? "root"} className="border-t first:border-t-0">
                    <p className="bg-muted/50 px-3 py-1.5 text-xs font-semibold">{unit.title ?? t("rootLessons")}</p>
                    {unit.lessons.map((lesson) => (
                      <label key={lesson._id} className="flex cursor-pointer items-center gap-2.5 border-t px-3 py-1.5 text-sm hover:bg-primary/5">
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={lessons.includes(lesson._id)}
                          onChange={() => setLessons((current) => (current.includes(lesson._id) ? current.filter((id) => id !== lesson._id) : [...current, lesson._id]))}
                        />
                        <span className="truncate">{lesson.title}</span>
                      </label>
                    ))}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t("bankLessonsHint")}</p>
            </Field>
          )}
          {save.error && <FieldError>{save.error.message}</FieldError>}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{tExams("cancel")}</DialogClose>
            <Button type="submit" disabled={save.isPending || !(name.trim() || suggested)}>
              {save.isPending ? tExams("saving") : tExams("create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
