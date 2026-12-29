"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { IconPencil, IconPlus, IconTrash, IconX } from "@easy-edu/icons";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import type { Lesson, LessonCheckpoint } from "@/lib/types/platforms";

import type { CheckpointInput } from "../_hooks/use-course-editor";
import { CheckpointAnswersDialog } from "./checkpoint-answers-dialog";

const MAX_CHECKPOINTS = 20;
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;
const MIN_GAP_SEC = 5;

interface Props {
  lesson: Lesson;
  editable: boolean;
  saving: boolean;
  error?: string | null;
  onSave: (checkpoints: CheckpointInput[]) => void;
}

type Draft = { key: string; id?: string; atSec: number; question: string; options: string[]; correct: number };

const toDraft = (row: LessonCheckpoint): Draft => ({
  key: row._id,
  id: row._id,
  atSec: row.atSec,
  question: row.question,
  options: [...row.options],
  correct: row.correct,
});

const formatTime = (totalSec: number): string => {
  const minutes = Math.floor(totalSec / 60);
  const seconds = Math.floor(totalSec % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const parseTime = (raw: string): number | null => {
  const parts = raw.trim().split(":");
  if (!parts.length || parts.length > 3 || parts.some((part) => !/^\d{1,5}$/.test(part))) return null;
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
};

export function LessonCheckpoints({ lesson, editable, saving, error, onSave }: Props) {
  const t = useTranslations("courses");

  const [rows, setRows] = useState<Draft[]>(() => (lesson.checkpoints ?? []).map(toDraft));
  const [editing, setEditing] = useState<Draft | null>(null);
  const [dirty, setDirty] = useState(false);

  const duration = lesson.durationSec ?? null;
  const sorted = [...rows].sort((a, b) => a.atSec - b.atSec);

  const save = (list: Draft[]) =>
    onSave(
      [...list]
        .sort((a, b) => a.atSec - b.atSec)
        .map(({ id, atSec, question, options, correct }) => ({
          ...(id ? { id } : {}),
          atSec,
          question: question.trim(),
          options: options.map((option) => option.trim()),
          correct,
        })),
    );

  const apply = (next: Draft[]) => {
    setRows(next);
    setEditing(null);
    setDirty(true);
    save(next);
  };

  const commit = (draft: Draft) =>
    apply(rows.some((row) => row.key === draft.key) ? rows.map((row) => (row.key === draft.key ? draft : row)) : [...rows, draft]);

  const remove = (key: string) => apply(rows.filter((row) => row.key !== key));

  return (
    <section className="space-y-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="text-sm font-medium">{t("checkpoints")}</p>
          <p className="text-xs text-muted-foreground">{t("checkpointsHint")}</p>
        </div>
        {(lesson.checkpoints ?? []).length > 0 && <CheckpointAnswersDialog lesson={lesson} />}
      </div>

      {sorted.length > 0 && (
        <ul className="space-y-2">
          {sorted.map((row) => (
            <li key={row.key} className="flex items-start gap-3 rounded-md border p-2.5">
              <span data-num className="mt-0.5 rounded bg-muted px-1.5 py-0.5 text-xs" dir="ltr">
                {formatTime(row.atSec)}
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block truncate text-sm" dir="auto">
                  {row.question}
                </span>
                <span className="block truncate text-xs text-muted-foreground" dir="auto">
                  {t("checkpointAnswer", { answer: row.options[row.correct] ?? "" })}
                </span>
              </span>
              {editable && !editing && !saving && (
                <span className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={t("edit")} onClick={() => setEditing(row)}>
                    <IconPencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive"
                    aria-label={t("delete")}
                    onClick={() => remove(row.key)}
                  >
                    <IconTrash />
                  </Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <CheckpointForm
          key={editing.key}
          draft={editing}
          others={rows.filter((row) => row.key !== editing.key)}
          duration={duration}
          onCancel={() => setEditing(null)}
          onCommit={commit}
        />
      ) : (
        editable && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={saving || rows.length >= MAX_CHECKPOINTS || !lesson.media}
              onClick={() =>
                setEditing({ key: `new-${Date.now()}`, atSec: 0, question: "", options: ["", ""], correct: 0 })
              }
            >
              <IconPlus data-icon="inline-start" />
              {t("addCheckpoint")}
            </Button>
            {saving && <span className="text-xs text-muted-foreground">{t("saving")}</span>}
            {dirty && !saving && error && (
              <Button size="sm" onClick={() => save(rows)}>
                {t("saveCheckpoints")}
              </Button>
            )}
            {!lesson.media && <span className="text-xs text-muted-foreground">{t("checkpointsNeedVideo")}</span>}
          </div>
        )
      )}

      {dirty && !saving && error && (
        <>
          <p className="text-xs text-warning">{t("checkpointsUnsaved")}</p>
          <FieldError>{error}</FieldError>
        </>
      )}
    </section>
  );
}

function CheckpointForm({
  draft,
  others,
  duration,
  onCancel,
  onCommit,
}: {
  draft: Draft;
  others: Draft[];
  duration: number | null;
  onCancel: () => void;
  onCommit: (draft: Draft) => void;
}) {
  const t = useTranslations("courses");

  const [time, setTime] = useState(draft.atSec ? formatTime(draft.atSec) : "");
  const [question, setQuestion] = useState(draft.question);
  const [options, setOptions] = useState(draft.options);
  const [correct, setCorrect] = useState(draft.correct);
  const [problem, setProblem] = useState<string | null>(null);

  const submit = () => {
    const atSec = parseTime(time);
    const clean = options.map((option) => option.trim());

    if (atSec === null || atSec < 1) return setProblem(t("checkpointTimeInvalid"));
    if (duration && atSec >= Math.floor(duration)) return setProblem(t("checkpointTimeAfterEnd"));
    if (others.some((row) => Math.abs(row.atSec - atSec) < MIN_GAP_SEC)) {
      return setProblem(t("checkpointTooClose", { seconds: MIN_GAP_SEC }));
    }
    if (!question.trim()) return setProblem(t("checkpointQuestionRequired"));
    if (clean.some((option) => !option)) return setProblem(t("checkpointOptionEmpty"));
    if (new Set(clean).size !== clean.length) return setProblem(t("checkpointOptionDuplicate"));

    onCommit({ ...draft, atSec, question: question.trim(), options: clean, correct });
  };

  const removeOption = (index: number) => {
    setOptions((list) => list.filter((_, at) => at !== index));
    setCorrect((current) => (current === index ? 0 : current > index ? current - 1 : current));
  };

  return (
    <div className="space-y-3 rounded-md border border-dashed p-3">
      <Field>
        <FieldLabel htmlFor="checkpoint-time">{t("checkpointTime")}</FieldLabel>
        <Input
          id="checkpoint-time"
          value={time}
          onChange={(event) => setTime(event.target.value)}
          placeholder="1:30"
          inputMode="numeric"
          dir="ltr"
          className="max-w-32"
          data-num
        />
        <FieldDescription>
          {duration ? t("checkpointTimeHintDuration", { duration: formatTime(duration) }) : t("checkpointTimeHint")}
        </FieldDescription>
      </Field>

      <Field>
        <FieldLabel htmlFor="checkpoint-question">{t("checkpointQuestion")}</FieldLabel>
        <Textarea
          id="checkpoint-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={2}
          maxLength={500}
        />
      </Field>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">{t("checkpointOptions")}</legend>
        <p className="text-xs text-muted-foreground">{t("checkpointOptionsHint")}</p>
        {options.map((option, index) => (
          <div key={index} className="flex items-center gap-2">
            <input
              type="radio"
              name={`correct-${draft.key}`}
              className="size-4 accent-primary"
              checked={correct === index}
              onChange={() => setCorrect(index)}
              aria-label={t("checkpointMarkCorrect", { number: index + 1 })}
            />
            <Input
              value={option}
              onChange={(event) => setOptions((list) => list.map((item, at) => (at === index ? event.target.value : item)))}
              maxLength={200}
              aria-label={t("checkpointOption", { number: index + 1 })}
              placeholder={t("checkpointOption", { number: index + 1 })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={t("delete")}
              disabled={options.length <= MIN_OPTIONS}
              onClick={() => removeOption(index)}
            >
              <IconX />
            </Button>
          </div>
        ))}
        {options.length < MAX_OPTIONS && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setOptions((list) => [...list, ""])}>
            <IconPlus data-icon="inline-start" />
            {t("checkpointAddOption")}
          </Button>
        )}
      </fieldset>

      {problem && <FieldError>{problem}</FieldError>}

      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={submit}>
          {t("checkpointDone")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </div>
  );
}
