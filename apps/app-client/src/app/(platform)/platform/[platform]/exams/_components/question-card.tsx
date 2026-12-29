"use client";

import type { ReactNode } from "react";
import { IconCheck, IconCircleCheck, IconListCheck, IconPencil, IconToggleRight } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";

import type { Difficulty, Question, QuestionType } from "../_hooks/types";

const TYPE_ICON = { MCQ: IconListCheck, TRUE_FALSE: IconToggleRight, ESSAY: IconPencil } as const;
const DIFFICULTY_VARIANT = { EASY: "success", MEDIUM: "warning", HARD: "destructive" } as const;

export function TypeBadge({ type }: { type: QuestionType }) {
  const t = useTranslations("exams");
  const Icon = TYPE_ICON[type];
  return (
    <Badge variant="muted">
      <Icon className="size-3.5" aria-hidden="true" />
      {t(`type.${type}`)}
    </Badge>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const t = useTranslations("exams");
  return <Badge variant={DIFFICULTY_VARIANT[difficulty]}>{t(`difficulty.${difficulty}`)}</Badge>;
}

export function QuestionCard({
  question,
  index,
  picked,
  actions,
  footer,
}: {
  question: Question;
  index?: number;
  picked?: { option: string | null; boolean: boolean | null };
  actions?: ReactNode;
  footer?: ReactNode;
}) {
  const t = useTranslations("exams");
  const format = useFormatter();

  const choice = (label: string, correct: boolean, chosen: boolean, key: string) => (
    <li
      key={key}
      className={cn(
        "flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm",
        correct && "border-success/40 bg-success/8",
        chosen && !correct && "border-destructive/40 bg-destructive/8",
      )}
    >
      <span
        className={cn(
          "grid size-4 shrink-0 place-items-center rounded-full border",
          correct && "border-success bg-success text-white",
          chosen && !correct && "border-destructive",
        )}
      >
        {correct && <IconCheck className="size-3" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1">{label}</span>
      {(correct || chosen) && (
        <span className={cn("shrink-0 whitespace-nowrap text-xs", correct ? "text-success" : "text-destructive")}>
          {chosen ? t(correct ? "studentCorrect" : "studentChoice") : t("correct")}
        </span>
      )}
    </li>
  );

  return (
    <article className="rounded-2xl border bg-card p-4">
      <header className="flex flex-wrap items-center gap-2">
        {index !== undefined && (
          <span className="grid size-6 place-items-center rounded-full bg-secondary text-xs font-semibold text-primary tabular-nums">
            {format.number(index + 1)}
          </span>
        )}
        <TypeBadge type={question.type} />
        <DifficultyBadge difficulty={question.difficulty} />
        <span className="text-xs text-muted-foreground">{t("points", { count: question.score })}</span>
        {question.tags.map((tag) => (
          <span key={tag} className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
            {tag}
          </span>
        ))}
        {actions && <span className="ms-auto flex items-center gap-1">{actions}</span>}
      </header>

      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed">{question.text}</p>

      {question.type === "MCQ" && (
        <ul className={cn("mt-3 grid gap-1.5", !picked && "sm:grid-cols-2")}>
          {question.options.map((option) =>
            choice(option.text, option._id === question.correctOption, picked?.option === option._id, option._id),
          )}
        </ul>
      )}

      {question.type === "TRUE_FALSE" && (
        <ul className="mt-3 grid grid-cols-2 gap-1.5 sm:max-w-sm">
          {[true, false].map((value) =>
            choice(t(value ? "true" : "false"), question.correctBoolean === value, picked?.boolean === value, String(value)),
          )}
        </ul>
      )}

      {question.type === "ESSAY" && (
        <div className="mt-3 space-y-2 text-sm">
          {question.rubric.length > 0 && (
            <ul className="space-y-1">
              {question.rubric.map((point) => (
                <li key={point._id} className="flex items-start gap-2">
                  <IconCircleCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                  <span className="min-w-0 flex-1">{point.text}</span>
                  <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{t("points", { count: point.score })}</span>
                </li>
              ))}
            </ul>
          )}
          {question.modelAnswer && (
            <p className="rounded-lg bg-muted/50 px-3 py-2 text-muted-foreground">
              <span className="font-medium text-foreground">{t("modelAnswer")}: </span>
              {question.modelAnswer}
            </p>
          )}
        </div>
      )}

      {footer}
    </article>
  );
}
