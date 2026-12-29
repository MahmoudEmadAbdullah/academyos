"use client";

import { useState } from "react";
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
import { FieldError } from "@academyos/frontend-shared/components/ui/field";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";

import SET_EXAM_FORM from "../_graphql/mutations/set-exam-form";
import { QUESTION_TYPES, type QuestionType } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { useQuestionBanks, useQuestions } from "../_hooks/use-question-banks";
import { DifficultyBadge, TypeBadge } from "./question-card";

export function ManualFormDialog({
  exam,
  open,
  onOpenChange,
  defaultBank,
}: {
  exam: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultBank: string;
}) {
  const t = useTranslations("exams");
  const format = useFormatter();
  const banks = useQuestionBanks();

  const [bank, setBank] = useState(defaultBank);
  const [type, setType] = useState<QuestionType | "">("");
  const [picked, setPicked] = useState<{ id: string; score: number }[]>([]);

  const questions = useQuestions(bank, { page: 1, limit: 100, type: type || undefined }, Boolean(bank));
  const save = useExamAction(SET_EXAM_FORM);

  const toggle = (id: string, score: number) =>
    setPicked((current) => (current.some((item) => item.id === id) ? current.filter((item) => item.id !== id) : [...current, { id, score }]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("setup.manualForm")}</DialogTitle>
          <DialogDescription>{t("setup.manualHint")}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          <NativeSelect className="w-auto" aria-label={t("setup.bank")} value={bank} onChange={(event) => setBank(event.target.value)}>
            <option value="">{t("setup.choose")}</option>
            {(banks.data ?? []).map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </NativeSelect>
          <NativeSelect className="w-auto" aria-label={t("question.type")} value={type} onChange={(event) => setType(event.target.value as QuestionType | "")}>
            <option value="">{t("allTypes")}</option>
            {QUESTION_TYPES.map((item) => (
              <option key={item} value={item}>{t(`type.${item}`)}</option>
            ))}
          </NativeSelect>
        </div>

        <ul className="max-h-[45dvh] divide-y overflow-y-auto rounded-xl border">
          {(questions.data?.data ?? []).map((question) => {
            const at = picked.findIndex((item) => item.id === question._id);
            return (
              <li key={question._id}>
                <label className="flex cursor-pointer items-start gap-3 px-3 py-2.5 hover:bg-muted/40">
                  <input
                    type="checkbox"
                    className="mt-1 size-4 shrink-0 accent-[var(--primary)]"
                    checked={at >= 0}
                    onChange={() => toggle(question._id, question.score)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm">{question.text}</span>
                    <span className="mt-1 flex flex-wrap items-center gap-1.5">
                      <TypeBadge type={question.type} />
                      <DifficultyBadge difficulty={question.difficulty} />
                      <span className="text-xs text-muted-foreground">{t("points", { count: question.score })}</span>
                    </span>
                  </span>
                  {at >= 0 && (
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">
                      {format.number(at + 1)}
                    </span>
                  )}
                </label>
              </li>
            );
          })}
          {bank && questions.data?.data.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">{t("question.noMatch")}</li>
          )}
          {!bank && <li className="p-6 text-center text-sm text-muted-foreground">{t("setup.pickBankFirst")}</li>}
        </ul>

        <p className="text-sm text-muted-foreground">
          {t("setup.manualPicked", { count: picked.length })} · {t("points", { count: picked.reduce((sum, item) => sum + item.score, 0) })}
        </p>
        {save.error && <FieldError>{save.error.message}</FieldError>}

        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
          <Button
            disabled={picked.length === 0 || save.isPending}
            onClick={() =>
              save.mutate({ input: { exam, questions: picked.map((item) => item.id) } }, { onSuccess: () => onOpenChange(false) })
            }
          >
            {save.isPending ? t("saving") : t("setup.addForm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
