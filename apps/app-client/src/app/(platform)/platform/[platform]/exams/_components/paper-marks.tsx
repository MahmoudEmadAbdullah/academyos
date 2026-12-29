"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { DataPager } from "@academyos/frontend-shared/components/custom/data-pager";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";

import RESOLVE_PAPER_MARK from "../_graphql/mutations/resolve-paper-mark";
import type { Exam } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { usePaperMarks } from "../_hooks/use-paper";

export function PaperMarks({ exam }: { exam: Exam }) {
  const t = useTranslations("exams.paper");
  const locale = useLocale();
  const { can } = usePlatform();
  const [page, setPage] = useState(1);
  const marks = usePaperMarks(exam._id, page);
  const resolve = useExamAction(RESOLVE_PAPER_MARK);
  const letters = locale.startsWith("ar") ? ["أ", "ب", "ج", "د", "هـ", "و"] : ["A", "B", "C", "D", "E", "F"];
  const grader = can("PLATFORM_EXAMS_GRADE");

  if (marks.isPending) return <Skeleton className="h-48 rounded-2xl" />;
  if (!marks.data?.data.length) {
    return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("noMarks")}</p>;
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{t("marksHint")}</p>
      {resolve.error && <p role="alert" className="text-sm text-destructive">{resolve.error.message}</p>}

      <ul className="space-y-3">
        {marks.data.data.map((row) => {
          const choices =
            row.question.type === "TRUE_FALSE"
              ? [
                  { value: "true", label: t("trueShort") },
                  { value: "false", label: t("falseShort") },
                ]
              : row.question.options.map((option, i) => ({ value: option._id, label: letters[i] ?? String(i + 1) }));
          const pick = (value: string | null) =>
            resolve.mutate({ input: { exam: exam._id, attempt: row.attempt, question: row.answer.question, value } });

          return (
            <li key={`${row.attempt}-${row.answer.question}`} className="rounded-2xl border bg-card p-4">
              <header className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium">{row.name ?? t("unnamed")}</span>
                <span className="text-muted-foreground">· {t("sheet.question", { number: row.number })}</span>
                <span className="text-muted-foreground">· {t(`mark.${row.answer.mark ?? "UNCLEAR"}`)}</span>
              </header>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{row.question.text}</p>
              {row.answer.cropUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={row.answer.cropUrl} alt={t("cropAlt")} className="mt-3 max-h-24 rounded-lg border bg-white" />
              )}
              {grader && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {choices.map((choice) => (
                    <Button key={choice.value} variant="outline" size="sm" disabled={resolve.isPending} onClick={() => pick(choice.value)}>
                      {choice.label}
                    </Button>
                  ))}
                  <Button variant="ghost" size="sm" disabled={resolve.isPending} onClick={() => pick(null)}>
                    {t("noAnswer")}
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <DataPager pagination={marks.data.pagination} onPageChange={setPage} pageSizeOptions={[30]} />
    </div>
  );
}
