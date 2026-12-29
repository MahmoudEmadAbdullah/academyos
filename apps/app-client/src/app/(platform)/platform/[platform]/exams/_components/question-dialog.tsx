"use client";

import { useState } from "react";
import { IconPlus, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";
import { useTranslations } from "next-intl";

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
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";

import SAVE_QUESTION from "../_graphql/mutations/save-question";
import { DIFFICULTIES, QUESTION_TYPES, type Difficulty, type Question, type QuestionType } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

type Draft = {
  type: QuestionType;
  difficulty: Difficulty;
  score: string;
  text: string;
  options: string[];
  correctIndex: number;
  correctBoolean: boolean;
  modelAnswer: string;
  rubric: { text: string; score: string }[];
  explanation: string;
  tags: string;
};

const toDraft = (question: Question | null): Draft => ({
  type: question?.type ?? "MCQ",
  difficulty: question?.difficulty ?? "MEDIUM",
  score: String(question?.score ?? 1),
  text: question?.text ?? "",
  options: question?.options.length ? question.options.map((option) => option.text) : ["", ""],
  correctIndex: Math.max(0, question?.options.findIndex((option) => option._id === question.correctOption) ?? 0),
  correctBoolean: question?.correctBoolean ?? true,
  modelAnswer: question?.modelAnswer ?? "",
  rubric: question?.rubric.map((point) => ({ text: point.text, score: String(point.score) })) ?? [],
  explanation: question?.explanation ?? "",
  tags: question?.tags.join("، ") ?? "",
});

export function QuestionDialog({
  bank,
  question,
  open,
  onOpenChange,
}: {
  bank: string;
  question: Question | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("exams");
  const save = useExamAction(SAVE_QUESTION, ["questions", "question-banks"]);
  const [draft, setDraft] = useState<Draft>(() => toDraft(question));

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));

  const removeOption = (index: number) =>
    setDraft((current) => ({
      ...current,
      options: current.options.filter((_, at) => at !== index),
      correctIndex: index === current.correctIndex ? 0 : current.correctIndex - (index < current.correctIndex ? 1 : 0),
    }));

  const rubricTotal = draft.rubric.reduce((sum, point) => sum + (Number(point.score) || 0), 0);
  const scoreLocked = draft.type === "ESSAY" && draft.rubric.some((point) => point.text.trim());

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      {
        input: {
          bank,
          question: question?._id,
          type: draft.type,
          difficulty: draft.difficulty,
          score: scoreLocked ? rubricTotal || 1 : Number(draft.score) || 0,
          text: draft.text,
          explanation: draft.explanation,
          tags: draft.tags.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean),
          ...(draft.type === "MCQ" && { options: draft.options, correctIndex: draft.correctIndex }),
          ...(draft.type === "TRUE_FALSE" && { correctBoolean: draft.correctBoolean }),
          ...(draft.type === "ESSAY" && {
            modelAnswer: draft.modelAnswer,
            rubric: draft.rubric
              .filter((point) => point.text.trim())
              .map((point) => ({ text: point.text, score: Number(point.score) || 0 })),
          }),
        },
      },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>{question ? t("question.edit") : t("question.new")}</DialogTitle>
            <DialogDescription>{t("question.hint")}</DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field>
              <FieldLabel htmlFor="q-type">{t("question.type")}</FieldLabel>
              <NativeSelect id="q-type" value={draft.type} onChange={(event) => set("type", event.target.value as QuestionType)}>
                {QUESTION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {t(`type.${type}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="q-difficulty">{t("question.difficulty")}</FieldLabel>
              <NativeSelect
                id="q-difficulty"
                value={draft.difficulty}
                onChange={(event) => set("difficulty", event.target.value as Difficulty)}
              >
                {DIFFICULTIES.map((difficulty) => (
                  <option key={difficulty} value={difficulty}>
                    {t(`difficulty.${difficulty}`)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="q-score">{t("question.score")}</FieldLabel>
              <Input
                id="q-score"
                type="number"
                min={0.5}
                step={0.5}
                dir="ltr"
                value={scoreLocked ? String(rubricTotal) : draft.score}
                disabled={scoreLocked}
                onChange={(event) => set("score", event.target.value)}
              />
              {scoreLocked && <FieldDescription>{t("question.scoreFromRubric")}</FieldDescription>}
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="q-text">{t("question.text")}</FieldLabel>
            <Textarea
              id="q-text"
              rows={3}
              value={draft.text}
              onChange={(event) => set("text", event.target.value)}
              maxLength={2000}
              required
              autoFocus
            />
          </Field>

          {draft.type === "MCQ" && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">{t("question.options")}</legend>
              <p className="text-xs text-muted-foreground">{t("question.optionsHint")}</p>
              {draft.options.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    className="size-4 shrink-0 accent-[var(--success)]"
                    checked={draft.correctIndex === index}
                    onChange={() => set("correctIndex", index)}
                    aria-label={t("question.markCorrect", { index: index + 1 })}
                  />
                  <Input
                    value={option}
                    onChange={(event) => set("options", draft.options.map((item, at) => (at === index ? event.target.value : item)))}
                    placeholder={t("question.option", { index: index + 1 })}
                    maxLength={500}
                    className={cn(draft.correctIndex === index && "border-success/60")}
                  />
                  {draft.options.length > MIN_OPTIONS && (
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeOption(index)} aria-label={t("question.removeOption", { index: index + 1 })}>
                      <IconTrash />
                    </Button>
                  )}
                </div>
              ))}
              {draft.options.length < MAX_OPTIONS && (
                <Button type="button" variant="ghost" size="sm" onClick={() => set("options", [...draft.options, ""])}>
                  <IconPlus data-icon="inline-start" />
                  {t("question.addOption")}
                </Button>
              )}
            </fieldset>
          )}

          {draft.type === "TRUE_FALSE" && (
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("question.answer")}</legend>
              <div className="flex gap-2">
                {[true, false].map((value) => (
                  <button
                    key={String(value)}
                    type="button"
                    aria-pressed={draft.correctBoolean === value}
                    onClick={() => set("correctBoolean", value)}
                    className={cn(
                      "flex-1 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                      draft.correctBoolean === value
                        ? "border-success/60 bg-success/10 text-success"
                        : "text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    {t(value ? "true" : "false")}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          {draft.type === "ESSAY" && (
            <>
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t("question.rubric")}</legend>
                <p className="text-xs leading-relaxed text-muted-foreground">{t("question.rubricHint")}</p>
                {draft.rubric.map((point, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      value={point.text}
                      onChange={(event) =>
                        set("rubric", draft.rubric.map((item, at) => (at === index ? { ...item, text: event.target.value } : item)))
                      }
                      placeholder={t("question.rubricPoint")}
                      maxLength={500}
                    />
                    <Input
                      type="number"
                      min={0.5}
                      step={0.5}
                      dir="ltr"
                      className="w-20 shrink-0"
                      value={point.score}
                      onChange={(event) =>
                        set("rubric", draft.rubric.map((item, at) => (at === index ? { ...item, score: event.target.value } : item)))
                      }
                      aria-label={t("question.score")}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => set("rubric", draft.rubric.filter((_, at) => at !== index))}
                      aria-label={t("delete")}
                    >
                      <IconTrash />
                    </Button>
                  </div>
                ))}
                {draft.rubric.length < 8 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => set("rubric", [...draft.rubric, { text: "", score: "1" }])}
                  >
                    <IconPlus data-icon="inline-start" />
                    {t("question.addRubric")}
                  </Button>
                )}
              </fieldset>

              <Field>
                <FieldLabel htmlFor="q-model">{t("modelAnswer")}</FieldLabel>
                <Textarea id="q-model" rows={2} value={draft.modelAnswer} onChange={(event) => set("modelAnswer", event.target.value)} maxLength={2000} />
              </Field>
            </>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="q-tags">{t("question.tags")}</FieldLabel>
              <Input id="q-tags" value={draft.tags} onChange={(event) => set("tags", event.target.value)} placeholder={t("question.tagsPlaceholder")} />
            </Field>
            <Field>
              <FieldLabel htmlFor="q-explanation">{t("question.explanation")}</FieldLabel>
              <Input id="q-explanation" value={draft.explanation} onChange={(event) => set("explanation", event.target.value)} maxLength={1000} />
            </Field>
          </div>

          {save.error && <FieldError>{save.error.message}</FieldError>}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>{t("cancel")}</DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? t("saving") : t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
