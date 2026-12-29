"use client";

import { useState } from "react";
import { IconRobot } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";

import GRADE_EXAM_ANSWER from "../_graphql/mutations/grade-exam-answer";
import type { GradedAnswer, Question, RubricState } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";

const WEIGHT: Record<RubricState, number> = { MET: 1, PARTIAL: 0.5, MISSED: 0 };

const STATES: RubricState[] = ["MET", "PARTIAL", "MISSED"];
const STATE_STYLE: Record<RubricState, string> = {
  MET: "border-success/60 bg-success/10 text-success",
  PARTIAL: "border-warning/60 bg-warning/10 text-warning",
  MISSED: "border-destructive/50 bg-destructive/10 text-destructive",
};

export function GradeForm({
  exam,
  attempt,
  question,
  answer,
  editable,
  needsReason = false,
}: {
  exam: string;
  attempt: string;
  question: Question;
  answer: GradedAnswer;
  editable: boolean;
  needsReason?: boolean;
}) {
  const t = useTranslations("exams.grading");
  const format = useFormatter();
  const grade = useExamAction(GRADE_EXAM_ANSWER);

  const hasRubric = question.rubric.length > 0;
  const [marks, setMarks] = useState<Record<string, RubricState>>(() =>
    Object.fromEntries(answer.rubric.map((mark) => [mark.point, mark.state])),
  );
  const [score, setScore] = useState(answer.score === null ? "" : String(answer.score));
  const [comment, setComment] = useState(answer.source === "MANUAL" ? (answer.reason ?? "") : "");
  const [reason, setReason] = useState("");

  const complete = question.rubric.every((point) => marks[point._id]);
  const computed = question.rubric.reduce((sum, point) => sum + point.score * (WEIGHT[marks[point._id]] ?? 0), 0);
  const fromAi = answer.source === "AI";

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    grade.mutate({
      input: {
        exam,
        attempt,
        question: answer.question,
        comment: comment.trim() || (fromAi ? answer.reason : null),
        ...(needsReason ? { reason: reason.trim() } : {}),
        ...(hasRubric
          ? { marks: question.rubric.map((point) => ({ point: point._id, state: marks[point._id] })) }
          : { score: Number(score) }),
      },
    });
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      {fromAi && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-secondary/60 px-3 py-2 text-sm">
          <IconRobot className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="font-medium">{t("aiSuggests", { score: answer.aiScore ?? 0, max: question.score })}</span>
          {answer.confidence !== null && (
            <span className={cn("text-xs", answer.confidence < 0.7 ? "text-warning" : "text-muted-foreground")}>
              {t("confidence", { percent: format.number(answer.confidence, { style: "percent", maximumFractionDigits: 0 }) })}
            </span>
          )}
          {answer.reason && <span className="basis-full text-muted-foreground">{answer.reason}</span>}
        </p>
      )}

      {hasRubric ? (
        <ul className="space-y-2">
          {question.rubric.map((point) => (
            <li key={point._id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 text-sm">
                {point.text} <span className="text-xs text-muted-foreground tabular-nums">({format.number(point.score)})</span>
              </span>
              <span className="flex gap-1" role="radiogroup" aria-label={point.text}>
                {STATES.map((state) => (
                  <button
                    key={state}
                    type="button"
                    role="radio"
                    aria-checked={marks[point._id] === state}
                    disabled={!editable}
                    onClick={() => setMarks((current) => ({ ...current, [point._id]: state }))}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-60",
                      marks[point._id] === state ? STATE_STYLE[state] : "text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    {t(`state.${state}`)}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{t("scoreOf", { max: question.score })}</span>
          <Input
            type="number"
            min={0}
            max={question.score}
            step={0.5}
            dir="ltr"
            className="w-24"
            value={score}
            disabled={!editable}
            onChange={(event) => setScore(event.target.value)}
            required
          />
        </label>
      )}

      {editable && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            placeholder={t("commentPlaceholder")}
            maxLength={500}
            className="min-w-48 flex-1"
            aria-label={t("comment")}
          />
          {hasRubric && (
            <span className="text-sm font-semibold tabular-nums">
              {t("total", { score: complete ? computed : "—", max: question.score })}
            </span>
          )}
          {needsReason && (
            <Input
              value={reason}
              maxLength={300}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t("reasonPlaceholder")}
              aria-label={t("reason")}
              className="basis-full"
            />
          )}
          <Button type="submit" size="sm" disabled={grade.isPending || (hasRubric ? !complete : score === "") || (needsReason && !reason.trim())}>
            {grade.isPending ? t("saving") : answer.needsReview ? t("approve") : answer.score === null ? t("save") : t("update")}
          </Button>
        </div>
      )}

      {grade.error && <p role="alert" className="text-sm text-destructive">{grade.error.message}</p>}
    </form>
  );
}
