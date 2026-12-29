"use client";

import { useState } from "react";
import Link from "next/link";
import { IconRefresh, IconRocket, IconSparkles, IconTrash } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useLocale, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@academyos/frontend-shared/components/ui/field";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { Textarea } from "@academyos/frontend-shared/components/ui/textarea";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { useConfirm } from "@/components/providers/components/confirm.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import { useStudentGroups } from "../../students/_hooks/use-access";
import DELETE_EXAM_FORM from "../_graphql/mutations/delete-exam-form";
import PUBLISH_EXAM from "../_graphql/mutations/publish-exam";
import SAVE_EXAM from "../_graphql/mutations/save-exam";
import SWAP_EXAM_FORM_QUESTION from "../_graphql/mutations/swap-exam-form-question";
import {
  DIFFICULTIES,
  QUESTION_TYPES,
  type Difficulty,
  type Exam,
  type ExamAudience,
  type ExamForm,
  type GradingMode,
  PAPER_SCRIPTS,
  type PaperAnswerScript,
  type QuestionType,
  formLetter,
} from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";
import { type Shortage, useGenerateForms } from "../_hooks/use-exams";
import { useQuestionBanks } from "../_hooks/use-question-banks";
import { ManualFormDialog } from "./manual-form-dialog";
import { QuestionCard } from "./question-card";

export const toLocalInput = (iso: string | null): string => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};

const slotKey = (bank: string | null, type: QuestionType, difficulty: Difficulty | null) => `${bank ?? "*"}|${type}|${difficulty ?? "*"}`;
const LEVELS: (Difficulty | null)[] = [...DIFFICULTIES, null];

export function ExamSetup({ exam, forms }: { exam: Exam; forms: ExamForm[] }) {
  const t = useTranslations("exams");
  const confirm = useConfirm();
  const format = useFormatter();
  const locale = useLocale();
  const { subdomain, can } = usePlatform();
  const editable = exam.status === "DRAFT" && can("PLATFORM_EXAMS_WRITE");
  const paper = exam.delivery === "PAPER";

  const banksQuery = useQuestionBanks();
  const courses = usePlatformCourses({ limit: 100 });
  const groups = useStudentGroups();

  const [settings, setSettings] = useState({
    title: exam.title,
    instructions: exam.instructions ?? "",
    audience: exam.audience,
    course: exam.course ?? "",
    group: exam.group ?? "",
    opensAt: toLocalInput(exam.opensAt),
    closesAt: toLocalInput(exam.closesAt),
    durationMin: exam.durationMin ? String(exam.durationMin) : "",
    shuffleQuestions: exam.shuffleQuestions,
    shuffleOptions: exam.shuffleOptions,
    gradingMode: exam.gradingMode,
    resultPolicy: exam.resultPolicy,
    releaseAt: toLocalInput(exam.releaseAt ?? null),
    reveal: exam.reveal,
    essayLines: exam.paperEssayLines ? String(exam.paperEssayLines) : "",
    answerScript: exam.paperAnswerScript,
    aiReading: exam.paperAiReading,
  });
  const [banks, setBanks] = useState<string[]>(exam.blueprint.banks?.length ? exam.blueprint.banks : exam.blueprint.bank ? [exam.blueprint.bank] : []);
  const [perBank, setPerBank] = useState(exam.blueprint.slots.some((slot) => slot.bank));
  const [formsCount, setFormsCount] = useState(String(exam.blueprint.forms));
  const [slots, setSlots] = useState<Record<string, string>>(() =>
    Object.fromEntries(exam.blueprint.slots.map((slot) => [slotKey(slot.bank, slot.type, slot.difficulty), String(slot.count)])),
  );
  const [shortages, setShortages] = useState<Shortage[]>([]);
  const [overlap, setOverlap] = useState<number | null>(null);
  const [activeForm, setActiveForm] = useState(0);
  const [manual, setManual] = useState(false);

  const save = useExamAction(SAVE_EXAM);
  const generate = useGenerateForms(exam._id);
  const swap = useExamAction(SWAP_EXAM_FORM_QUESTION);
  const removeForm = useExamAction(DELETE_EXAM_FORM);
  const publish = useExamAction(PUBLISH_EXAM);

  const set = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) =>
    setSettings((current) => ({ ...current, [key]: value }));

  const bankOptions = (banksQuery.data ?? []).filter((item) => !exam.course || !item.course || item.course === exam.course);
  const bankName = (id: string | null) => (id ? (banksQuery.data?.find((item) => item._id === id)?.name ?? "") : "");
  const availableOf = (ids: string[], type: QuestionType, difficulty: Difficulty | null) =>
    (banksQuery.data ?? [])
      .filter((item) => ids.includes(item._id))
      .flatMap((item) => item.slots)
      .filter((slot) => slot.type === type && (difficulty === null || slot.difficulty === difficulty))
      .reduce((sum, slot) => sum + slot.count, 0);

  const blueprintSlots = (perBank ? banks : [null]).flatMap((bankId) =>
    QUESTION_TYPES.flatMap((type) =>
      LEVELS.map((difficulty) => ({
        type,
        difficulty,
        bank: bankId,
        count: Math.max(0, Math.floor(Number(slots[slotKey(bankId, type, difficulty)]) || 0)),
      })),
    ),
  ).filter((slot) => slot.count > 0);
  const perForm = blueprintSlots.reduce((sum, slot) => sum + slot.count, 0);

  const settingsInput = () => ({
    exam: exam._id,
    title: settings.title,
    instructions: settings.instructions || null,
    audience: settings.audience,
    course: settings.audience === "COURSE" ? settings.course || null : null,
    group: settings.audience === "GROUP" ? settings.group || null : null,
    opensAt: settings.opensAt ? new Date(settings.opensAt).toISOString() : null,
    closesAt: settings.closesAt ? new Date(settings.closesAt).toISOString() : null,
    durationMin: settings.durationMin ? Number(settings.durationMin) : null,
    shuffleQuestions: settings.shuffleQuestions,
    shuffleOptions: settings.shuffleOptions,
    gradingMode: settings.gradingMode,
    resultPolicy: settings.resultPolicy,
    releaseAt: settings.resultPolicy === "SCHEDULED" && settings.releaseAt ? new Date(settings.releaseAt).toISOString() : null,
    reveal: settings.reveal,
    ...(paper
      ? {
          paperEssayLines: settings.essayLines ? Math.min(20, Math.max(1, Number(settings.essayLines) || 1)) : null,
          paperAnswerScript: settings.answerScript,
          paperAiReading: settings.aiReading,
        }
      : {}),
  });

  const blueprintInput = () => ({
    exam: exam._id,
    blueprint: { banks, forms: Math.min(10, Math.max(1, Number(formsCount) || 1)), slots: blueprintSlots },
  });

  const runGenerate = async () => {
    setShortages([]);
    setOverlap(null);
    try {
      await save.mutateAsync({ input: blueprintInput() });
      const result = await generate.mutateAsync();
      setShortages(result.shortages);
      if (result.success) {
        setOverlap(result.overlap);
        setActiveForm(0);
      }
    } catch {
    }
  };

  const runPublish = async () => {
    const ok = await confirm({
      title: t("setup.publish"),
      description: paper ? t("paper.publishConfirm") : t("setup.publishConfirm"),
      confirmLabel: t("setup.publish"),
    });
    if (!ok) return;
    try {
      await save.mutateAsync({ input: settingsInput() });
      await publish.mutateAsync({ exam: exam._id });
    } catch {
    }
  };

  const shown = forms.find((form) => form.index === activeForm) ?? forms[0];
  const error = save.error ?? generate.error ?? swap.error ?? removeForm.error ?? publish.error;
  const hasEssay = forms.some((form) => form.questions.some((question) => question.type === "ESSAY"));

  return (
    <div className="space-y-5">
      <Section step={1} title={t("setup.settingsTitle")} hint={t("setup.settingsHint")}>
        <fieldset disabled={!editable} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Field className="lg:col-span-2">
            <FieldLabel htmlFor="s-title">{t("setup.title")}</FieldLabel>
            <Input id="s-title" value={settings.title} onChange={(event) => set("title", event.target.value)} maxLength={160} />
          </Field>
          <Field className="lg:col-span-2">
            <FieldLabel htmlFor="s-instructions">{t("setup.instructions")}</FieldLabel>
            <Textarea id="s-instructions" rows={2} value={settings.instructions} onChange={(event) => set("instructions", event.target.value)} maxLength={2000} />
          </Field>

          <Field>
            <FieldLabel htmlFor="s-audience">{t("setup.audience")}</FieldLabel>
            <NativeSelect id="s-audience" value={settings.audience} onChange={(event) => set("audience", event.target.value as ExamAudience)}>
              <option value="ALL">{t("audience.ALL")}</option>
              <option value="COURSE">{t("audience.COURSE")}</option>
              <option value="GROUP">{t("audience.GROUP")}</option>
            </NativeSelect>
          </Field>
          {settings.audience === "COURSE" && (
            <Field>
              <FieldLabel htmlFor="s-course">{t("setup.course")}</FieldLabel>
              <NativeSelect id="s-course" value={settings.course} onChange={(event) => set("course", event.target.value)}>
                <option value="">{t("setup.choose")}</option>
                {(courses.data?.data ?? []).map((course) => (
                  <option key={course._id} value={course._id}>{course.title}</option>
                ))}
              </NativeSelect>
              <FieldDescription>{t("setup.courseHint")}</FieldDescription>
            </Field>
          )}
          {settings.audience === "GROUP" && (
            <Field>
              <FieldLabel htmlFor="s-group">{t("setup.group")}</FieldLabel>
              <NativeSelect id="s-group" value={settings.group} onChange={(event) => set("group", event.target.value)}>
                <option value="">{t("setup.choose")}</option>
                {(groups.data ?? []).map((group) => (
                  <option key={group._id} value={group._id}>{group.name}</option>
                ))}
              </NativeSelect>
            </Field>
          )}
          {settings.audience === "ALL" && <span className="hidden lg:block" />}

          {paper ? (
            <>
            <Field>
              <FieldLabel htmlFor="s-lines">{t("paper.essayLines")}</FieldLabel>
              <Input id="s-lines" type="number" min={1} max={20} dir="ltr" value={settings.essayLines} onChange={(event) => set("essayLines", event.target.value)} placeholder="6" />
              <FieldDescription>{t("paper.essayLinesHint")}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="s-script">{t("paper.ai.script")}</FieldLabel>
              <NativeSelect id="s-script" value={settings.answerScript} onChange={(event) => set("answerScript", event.target.value as PaperAnswerScript)}>
                {PAPER_SCRIPTS.map((script) => (
                  <option key={script} value={script}>{t(`paper.ai.scripts.${script}`)}</option>
                ))}
              </NativeSelect>
              <FieldDescription>{t("paper.ai.scriptHint")}</FieldDescription>
            </Field>
            <label className="flex items-start gap-2 text-sm lg:col-span-2">
              <Switch checked={settings.aiReading} onCheckedChange={(value) => set("aiReading", value)} />
              <span>
                <span className="font-medium">{t("paper.ai.toggle")}</span>
                <span className="block text-muted-foreground">{t("paper.ai.toggleHint")}</span>
              </span>
            </label>
            </>
          ) : (
          <>
          <Field>
            <FieldLabel htmlFor="s-opens">{t("setup.opensAt")}</FieldLabel>
            <Input id="s-opens" type="datetime-local" dir="ltr" value={settings.opensAt} onChange={(event) => set("opensAt", event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="s-closes">{t("setup.closesAt")}</FieldLabel>
            <Input id="s-closes" type="datetime-local" dir="ltr" value={settings.closesAt} onChange={(event) => set("closesAt", event.target.value)} />
          </Field>
          <Field>
            <FieldLabel htmlFor="s-duration">{t("setup.duration")}</FieldLabel>
            <Input id="s-duration" type="number" min={1} max={600} dir="ltr" value={settings.durationMin} onChange={(event) => set("durationMin", event.target.value)} placeholder="—" />
            <FieldDescription>{t("setup.durationHint")}</FieldDescription>
          </Field>
          <div className="space-y-3 self-center">
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.shuffleQuestions} onCheckedChange={(value) => set("shuffleQuestions", value)} />
              {t("setup.shuffleQuestions")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={settings.shuffleOptions} onCheckedChange={(value) => set("shuffleOptions", value)} />
              {t("setup.shuffleOptions")}
            </label>
          </div>

          <Field>
            <FieldLabel htmlFor="s-grading">{t("setup.grading")}</FieldLabel>
            <NativeSelect id="s-grading" value={settings.gradingMode} onChange={(event) => set("gradingMode", event.target.value as GradingMode)}>
              <option value="AI_REVIEW">{t("grading.mode.AI_REVIEW")}</option>
              <option value="AUTO">{t("grading.mode.AUTO")}</option>
              <option value="MANUAL">{t("grading.mode.MANUAL")}</option>
            </NativeSelect>
            <FieldDescription>{t(`grading.modeHint.${settings.gradingMode}`)}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="s-policy">{t("setup.resultPolicy")}</FieldLabel>
            <NativeSelect id="s-policy" value={settings.resultPolicy} onChange={(event) => set("resultPolicy", event.target.value as Exam["resultPolicy"])}>
              <option value="MANUAL">{t("setup.policy.MANUAL")}</option>
              <option value="SCHEDULED">{t("setup.policy.SCHEDULED")}</option>
              <option value="IMMEDIATE">{t("setup.policy.IMMEDIATE")}</option>
            </NativeSelect>
          </Field>
          {settings.resultPolicy === "SCHEDULED" && (
            <Field>
              <FieldLabel htmlFor="s-release">{t("setup.releaseAt")}</FieldLabel>
              <Input id="s-release" type="datetime-local" dir="ltr" value={settings.releaseAt} onChange={(event) => set("releaseAt", event.target.value)} />
              <FieldDescription>{t("setup.releaseAtHint")}</FieldDescription>
            </Field>
          )}
          </>
          )}
          <Field>
            <FieldLabel htmlFor="s-reveal">{t("setup.reveal")}</FieldLabel>
            <NativeSelect id="s-reveal" value={settings.reveal} onChange={(event) => set("reveal", event.target.value as Exam["reveal"])}>
              <option value="SCORE">{t("setup.revealOption.SCORE")}</option>
              <option value="ANSWERS">{t("setup.revealOption.ANSWERS")}</option>
            </NativeSelect>
            <FieldDescription>{t("setup.revealHint")}</FieldDescription>
          </Field>
        </fieldset>

        {editable && (
          <div className="mt-4 flex justify-end">
            <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate({ input: settingsInput() })}>
              {save.isPending ? t("saving") : t("setup.saveSettings")}
            </Button>
          </div>
        )}
      </Section>

      {editable && (
        <Section step={2} title={t("setup.blueprintTitle")} hint={t("setup.blueprintHint")}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
            <Field>
              <FieldLabel>{t("setup.banks")}</FieldLabel>
              {bankOptions.length === 0 ? (
                <FieldDescription>
                  <Link href={platformHref(subdomain, "/exams/banks")} className="font-medium text-primary hover:underline">
                    {t("list.goBanks")}
                  </Link>
                </FieldDescription>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {bankOptions.map((item) => {
                    const on = banks.includes(item._id);
                    return (
                      <button
                        key={item._id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setBanks((current) => (on ? current.filter((id) => id !== item._id) : [...current, item._id]))}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors",
                          on ? "border-primary bg-primary/10 font-medium text-primary" : "hover:border-primary/40",
                        )}
                      >
                        {item.name}
                        <span className="text-xs tabular-nums opacity-70">{format.number(item.questions)}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </Field>
            <Field>
              <FieldLabel htmlFor="b-forms">{t("setup.formsCount")}</FieldLabel>
              <Input id="b-forms" type="number" min={1} max={10} dir="ltr" value={formsCount} onChange={(event) => setFormsCount(event.target.value)} />
            </Field>
          </div>

          {banks.length > 1 && (
            <div className="mt-4 inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label={t("setup.mode")}>
              {([false, true] as const).map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  role="radio"
                  aria-checked={perBank === value}
                  onClick={() => setPerBank(value)}
                  className={cn("rounded-lg px-3.5 py-1.5 text-sm transition-colors", perBank === value ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}
                >
                  {value ? t("setup.modePerBank") : t("setup.modeMix")}
                </button>
              ))}
            </div>
          )}

          {banks.length > 0 &&
            (perBank && banks.length > 1 ? banks : [null]).map((bankId) => {
              const scope = bankId ? [bankId] : banks;
              return (
                <div key={bankId ?? "mix"} className="mt-4">
                  {bankId && <p className="mb-2 text-sm font-semibold">{bankName(bankId)}</p>}
                  <div className="overflow-x-auto rounded-xl border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-xs text-muted-foreground">
                          <th scope="col" className="px-3 py-2 text-start font-medium">{t("setup.perForm")}</th>
                          {LEVELS.map((difficulty) => (
                            <th key={difficulty ?? "any"} scope="col" className="px-3 py-2 text-center font-medium">
                              {difficulty ? t(`difficulty.${difficulty}`) : t("setup.anyLevel")}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {QUESTION_TYPES.map((type) => (
                          <tr key={type} className="border-t">
                            <th scope="row" className="px-3 py-2 text-start font-medium">{t(`type.${type}`)}</th>
                            {LEVELS.map((difficulty) => {
                              const key = slotKey(perBank && banks.length > 1 ? bankId : null, type, difficulty);
                              const available = availableOf(scope, type, difficulty);
                              const short =
                                shortages.some((item) => item.type === type && item.difficulty === difficulty && (item.bank ?? null) === (perBank ? bankId : null)) ||
                                (Number(slots[key]) || 0) > available;
                              return (
                                <td key={difficulty ?? "any"} className="px-3 py-2 text-center">
                                  <Input
                                    type="number"
                                    min={0}
                                    dir="ltr"
                                    inputMode="numeric"
                                    className={cn("mx-auto w-20 text-center", short && "border-destructive")}
                                    value={slots[key] ?? ""}
                                    placeholder="0"
                                    onChange={(event) => setSlots((current) => ({ ...current, [key]: event.target.value }))}
                                    aria-label={`${t(`type.${type}`)} · ${difficulty ? t(`difficulty.${difficulty}`) : t("setup.anyLevel")}`}
                                  />
                                  <span className={cn("mt-1 block text-[11px] tabular-nums", short ? "text-destructive" : "text-muted-foreground")}>
                                    {t("setup.available", { count: available })}
                                  </span>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}

          {shortages.length > 0 && (
            <ul role="alert" className="mt-3 space-y-1 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {shortages.map((item) => (
                <li key={slotKey(item.bank, item.type, item.difficulty)}>
                  {item.bank ? `${bankName(item.bank)}: ` : ""}
                  {t("setup.shortage", {
                    type: t(`type.${item.type}`),
                    difficulty: item.difficulty ? t(`difficulty.${item.difficulty}`) : t("setup.anyLevel"),
                    need: item.count,
                    have: item.available,
                  })}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{t("setup.perFormTotal", { count: perForm })}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setManual(true)}>{t("setup.manualForm")}</Button>
              <Button disabled={!banks.length || perForm === 0 || save.isPending || generate.isPending} onClick={runGenerate}>
                <IconSparkles data-icon="inline-start" />
                {generate.isPending ? t("setup.generating") : forms.length ? t("setup.regenerate") : t("setup.generate")}
              </Button>
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{t("setup.generateHint")}</p>
        </Section>
      )}

      <Section step={editable ? 3 : 2} title={t("setup.formsTitle")} hint={t("setup.formsHint")}>
        {forms.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("setup.noForms")}</p>
        ) : (
          <>
            {overlap !== null && (
              <p className="mb-3 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
                {overlap === 0 ? t("setup.noOverlap") : t("setup.overlap", { percent: format.number(overlap, { style: "percent", maximumFractionDigits: 0 }) })}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t("setup.formsTitle")}>
                {forms.map((form) => (
                  <button
                    key={form._id}
                    type="button"
                    role="tab"
                    aria-selected={shown?.index === form.index}
                    onClick={() => setActiveForm(form.index)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors",
                      shown?.index === form.index ? "border-primary/50 bg-secondary text-primary" : "text-muted-foreground hover:bg-muted/50",
                    )}
                  >
                    {t("form", { letter: formLetter(form.index, locale) })}
                  </button>
                ))}
              </div>
              {shown && (
                <p className="ms-auto text-sm text-muted-foreground">
                  {t("list.questions", { count: shown.questions.length })} · {t("points", { count: shown.totalScore })}
                </p>
              )}
              {editable && shown && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={removeForm.isPending}
                  onClick={async () => {
                    const ok = await confirm({
                      title: t("setup.deleteForm"),
                      description: t("setup.deleteFormConfirm"),
                      confirmLabel: t("delete"),
                      destructive: true,
                    });
                    if (ok) removeForm.mutate({ exam: exam._id, index: shown.index });
                  }}
                  aria-label={t("setup.deleteForm")}
                >
                  <IconTrash />
                </Button>
              )}
            </div>

            {shown && (
              <ul className="mt-3 space-y-3">
                {shown.questions.map((question, index) => (
                  <li key={question._id}>
                    <QuestionCard
                      question={question}
                      index={index}
                      actions={
                        editable && (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={swap.isPending}
                            onClick={() => swap.mutate({ exam: exam._id, index: shown.index, question: question._id })}
                          >
                            <IconRefresh data-icon="inline-start" />
                            {t("setup.swap")}
                          </Button>
                        )
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Section>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{error.message}</p>
      )}

      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
          <p className="min-w-0 flex-1 text-sm text-muted-foreground">
            {hasEssay && settings.gradingMode !== "MANUAL" ? t("setup.publishHintAi") : t("setup.publishHint")}
          </p>
          <Button disabled={forms.length === 0 || publish.isPending || save.isPending} onClick={runPublish}>
            <IconRocket data-icon="inline-start" />
            {publish.isPending ? t("setup.publishing") : t("setup.publish")}
          </Button>
        </div>
      )}

      {manual && <ManualFormDialog exam={exam._id} open onOpenChange={setManual} defaultBank={banks[0] ?? ""} />}
    </div>
  );
}

function Section({ step, title, hint, children }: { step: number; title: string; hint: string; children: React.ReactNode }) {
  const format = useFormatter();
  return (
    <section className="rounded-2xl border bg-card p-5">
      <header className="mb-4 flex items-start gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground tabular-nums">
          {format.number(step)}
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
      </header>
      {children}
    </section>
  );
}
