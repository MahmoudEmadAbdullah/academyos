"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconArrowRight, IconFileSpreadsheet, IconPencil, IconPlus, IconSearch, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { platformHref } from "@/lib/utils/platform-path";

import DELETE_QUESTION_BANK from "../_graphql/mutations/delete-question-bank";
import DELETE_QUESTIONS from "../_graphql/mutations/delete-questions";
import { DIFFICULTIES, QUESTION_TYPES, type Difficulty, type Question, type QuestionType } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { CreateAssessmentDialog } from "./create-assessment-dialog";
import { useQuestionBanks, useQuestions } from "../_hooks/use-question-banks";
import { BankPracticeCard } from "./bank-practice-card";
import { ImportDialog } from "./import-dialog";
import { QuestionCard } from "./question-card";
import { QuestionDialog } from "./question-dialog";

export function BankView({ bankId }: { bankId: string }) {
  const t = useTranslations("exams");
  const confirm = useConfirm();
  const format = useFormatter();
  const router = useRouter();
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_EXAMS_WRITE");

  const [page, setPage] = useState(1);
  const [type, setType] = useState<QuestionType | "">("");
  const [difficulty, setDifficulty] = useState<Difficulty | "">("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Question | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  const banks = useQuestionBanks(bankId);
  const bank = banks.data?.[0];
  const questions = useQuestions(bankId, {
    page,
    limit: 10,
    type: type || undefined,
    difficulty: difficulty || undefined,
    search: search.trim() || undefined,
  });

  const removeQuestion = useExamAction(DELETE_QUESTIONS, ["questions", "question-banks"]);
  const removeBank = useExamAction(DELETE_QUESTION_BANK, ["question-banks"]);

  const countOf = (slotType: QuestionType, slotDifficulty: Difficulty) =>
    bank?.slots.find((slot) => slot.type === slotType && slot.difficulty === slotDifficulty)?.count ?? 0;

  const [assessing, setAssessing] = useState(false);
  const backHref = platformHref(subdomain, bank?.folder ? `/exams/banks/folders/${bank.folder}` : "/exams/banks");

  if (banks.isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!bank) {
    return (
      <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
        {t("banks.notFound")}{" "}
        <Link href={backHref} className="font-medium text-primary hover:underline">
          {t("banks.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1 basis-60 space-y-1">
          <Link href={backHref} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <IconArrowRight className="size-4 ltr:-scale-x-100" aria-hidden="true" />
            {t("banks.back")}
          </Link>
          <h1 className="truncate text-2xl font-semibold tracking-tight">{bank.name}</h1>
          {bank.description && <p className="text-sm text-muted-foreground">{bank.description}</p>}
        </div>

        {editable && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setImporting(true)}>
              <IconFileSpreadsheet data-icon="inline-start" />
              {t("import.button")}
            </Button>
            <Button variant="outline" onClick={() => setAssessing(true)} disabled={!bank.questions}>
              {t("banks.assess")}
            </Button>
            <Button onClick={() => setEditing("new")}>
              <IconPlus data-icon="inline-start" />
              {t("question.new")}
            </Button>
          </div>
        )}
      </header>
      <CreateAssessmentDialog
        open={assessing}
        onOpenChange={setAssessing}
        preset={{ kind: bank.lessons.length > 1 ? "UNIT" : "QUIZ", course: bank.course, lessons: bank.lessons, banks: [bank._id] }}
      />

      <section className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full text-sm">
          <caption className="border-b px-4 py-3 text-start text-xs text-muted-foreground">{t("banks.slotsHint")}</caption>
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-2 text-start font-medium">{t("question.type")}</th>
              {DIFFICULTIES.map((item) => (
                <th key={item} scope="col" className="px-4 py-2 text-center font-medium">{t(`difficulty.${item}`)}</th>
              ))}
              <th scope="col" className="px-4 py-2 text-center font-medium">{t("total")}</th>
            </tr>
          </thead>
          <tbody>
            {QUESTION_TYPES.map((rowType) => (
              <tr key={rowType} className="border-t">
                <th scope="row" className="px-4 py-2.5 text-start font-medium">{t(`type.${rowType}`)}</th>
                {DIFFICULTIES.map((item) => {
                  const count = countOf(rowType, item);
                  return (
                    <td key={item} className={cn("px-4 py-2.5 text-center tabular-nums", count === 0 && "text-muted-foreground/50")}>
                      {format.number(count)}
                    </td>
                  );
                })}
                <td className="px-4 py-2.5 text-center font-semibold tabular-nums">
                  {format.number(DIFFICULTIES.reduce((sum, item) => sum + countOf(rowType, item), 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <BankPracticeCard key={bank.practiceCourse ?? "none"} bank={bank} />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1 sm:max-w-xs">
          <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder={t("question.search")}
            className="ps-8"
          />
        </div>
        <NativeSelect
          className="w-auto"
          aria-label={t("question.type")}
          value={type}
          onChange={(event) => {
            setType(event.target.value as QuestionType | "");
            setPage(1);
          }}
        >
          <option value="">{t("allTypes")}</option>
          {QUESTION_TYPES.map((item) => (
            <option key={item} value={item}>{t(`type.${item}`)}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          className="w-auto"
          aria-label={t("question.difficulty")}
          value={difficulty}
          onChange={(event) => {
            setDifficulty(event.target.value as Difficulty | "");
            setPage(1);
          }}
        >
          <option value="">{t("allDifficulties")}</option>
          {DIFFICULTIES.map((item) => (
            <option key={item} value={item}>{t(`difficulty.${item}`)}</option>
          ))}
        </NativeSelect>
      </div>

      {questions.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : questions.error ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{t("loadError")}</p>
      ) : questions.data.data.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          {bank.questions === 0 ? t("question.empty") : t("question.noMatch")}
        </p>
      ) : (
        <>
          <ul className={cn("space-y-3 transition-opacity", questions.isFetching && "opacity-70")}>
            {questions.data.data.map((question) => (
              <li key={question._id}>
                <QuestionCard
                  question={question}
                  actions={
                    editable && (
                      <>
                        <Button variant="ghost" size="icon-sm" onClick={() => setEditing(question)} aria-label={t("question.edit")}>
                          <IconPencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={removeQuestion.isPending}
                          onClick={async () => {
                            const ok = await confirm({
                              title: t("question.deleteTitle"),
                              description: t("question.deleteConfirm"),
                              confirmLabel: t("delete"),
                              destructive: true,
                            });
                            if (ok) removeQuestion.mutate({ questions: [question._id] });
                          }}
                          aria-label={t("delete")}
                        >
                          <IconTrash />
                        </Button>
                      </>
                    )
                  }
                />
              </li>
            ))}
          </ul>
          <DataPager pagination={questions.data.pagination} onPageChange={setPage} pageSizeOptions={[10]} />
        </>
      )}

      {editable && (
        <div className="flex justify-end border-t pt-4">
          <Button
            variant="ghost"
            className="text-destructive hover:text-destructive"
            disabled={removeBank.isPending}
            onClick={async () => {
              const ok = await confirm({
                title: t("banks.delete"),
                description: t("banks.deleteConfirm"),
                confirmLabel: t("delete"),
                destructive: true,
              });
              if (ok) removeBank.mutate({ bank: bankId }, { onSuccess: () => router.push(backHref) });
            }}
          >
            <IconTrash data-icon="inline-start" />
            {t("banks.delete")}
          </Button>
        </div>
      )}

      {editing && (
        <QuestionDialog
          key={editing === "new" ? "new" : editing._id}
          bank={bankId}
          question={editing === "new" ? null : editing}
          open
          onOpenChange={(open) => !open && setEditing(null)}
        />
      )}
      <ImportDialog bank={bankId} open={importing} onOpenChange={setImporting} />
    </div>
  );
}
