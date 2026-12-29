"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type TablerIcon,
  IconArrowsShuffle,
  IconBolt,
  IconBooks,
  IconCertificate,
  IconCheck,
  IconClipboardCheck,
  IconDeviceDesktop,
  IconListCheck,
  IconAlertTriangle,
  IconScan,
  IconStack2,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import GENERATE_EXAM_FORMS from "../_graphql/mutations/generate-exam-forms";
import SAVE_EXAM from "../_graphql/mutations/save-exam";
import { QUESTION_TYPES, type AssessmentKind, type BlueprintSlot, type QuestionBank, type QuestionType } from "../_hooks/types";
import { useCurriculum } from "../_hooks/use-bank-folders";
import { useExamAction } from "../_hooks/use-exam-action";
import { useQuestionBanks } from "../_hooks/use-question-banks";

export type AssessmentPreset = {
  kind?: AssessmentKind;
  paper?: boolean;
  course?: string | null;
  lessons?: string[];
  banks?: string[];
};

export const KIND_META: Record<AssessmentKind, { icon: TablerIcon; tone: string; bar: string }> = {
  HOMEWORK: { icon: IconClipboardCheck, tone: "text-teal-600 dark:text-teal-400", bar: "bg-teal-500" },
  QUIZ: { icon: IconBolt, tone: "text-primary", bar: "bg-primary" },
  UNIT: { icon: IconStack2, tone: "text-violet-600 dark:text-violet-400", bar: "bg-violet-500" },
  FINAL: { icon: IconCertificate, tone: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500" },
};
const KINDS: AssessmentKind[] = ["HOMEWORK", "QUIZ", "UNIT", "FINAL"];
const SUGGESTED_TOTAL: Record<AssessmentKind, number> = { HOMEWORK: 10, QUIZ: 15, UNIT: 30, FINAL: 50 };
const BANK_COLORS = ["bg-primary", "bg-violet-500", "bg-teal-500", "bg-amber-500", "bg-pink-500", "bg-slate-500", "bg-emerald-500", "bg-cyan-500"];

type Counts = Record<QuestionType, number>;
const EMPTY: Counts = { MCQ: 0, TRUE_FALSE: 0, ESSAY: 0 };

export function CreateAssessmentDialog({
  open,
  onOpenChange,
  preset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset?: AssessmentPreset;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-hidden p-0 sm:max-w-5xl">
        {open && <Wizard preset={preset} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Wizard({ preset, onClose }: { preset?: AssessmentPreset; onClose: () => void }) {
  const t = useTranslations("exams.create");
  const tExams = useTranslations("exams");
  const format = useFormatter();
  const router = useRouter();
  const { subdomain } = usePlatform();

  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<AssessmentKind>(preset?.kind ?? "QUIZ");
  const [paper, setPaper] = useState(Boolean(preset?.paper) && preset?.kind !== "HOMEWORK");
  const [course, setCourse] = useState(preset?.course ?? "");
  const [lessons, setLessons] = useState<string[]>(preset?.lessons ?? []);
  const [title, setTitle] = useState("");
  const [titleTouched, setTitleTouched] = useState(false);
  const [banks, setBanks] = useState<string[]>(preset?.banks ?? []);
  const [banksTouched, setBanksTouched] = useState(Boolean(preset?.banks?.length));
  const [perBank, setPerBank] = useState(false);
  const [mix, setMix] = useState<Counts>(EMPTY);
  const [byBank, setByBank] = useState<Record<string, Counts>>({});
  const [countsTouched, setCountsTouched] = useState(false);
  const [forms, setForms] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const courses = usePlatformCourses({ limit: 100 });
  const curriculum = useCurriculum(course || null);
  const allBanks = useQuestionBanks();
  const save = useExamAction(SAVE_EXAM, ["exams"]);
  const generate = useExamAction(GENERATE_EXAM_FORMS, ["exam"]);

  const single = kind === "HOMEWORK";
  const courseBanks = useMemo(() => (allBanks.data ?? []).filter((bank) => bank.course === course), [allBanks.data, course]);
  const bankById = useMemo(() => new Map((allBanks.data ?? []).map((bank) => [bank._id, bank])), [allBanks.data]);
  const lessonTitle = useMemo(() => new Map(curriculum.units.flatMap((unit) => unit.lessons.map((lesson) => [lesson._id, lesson.title]))), [curriculum.units]);
  const banksOfLesson = (lesson: string) => courseBanks.filter((bank) => bank.lessons.includes(lesson));
  const courseTitle = (courses.data?.data ?? []).find((item) => item._id === course)?.title ?? "";

  const available = (bank: QuestionBank, type: QuestionType) => bank.slots.filter((slot) => slot.type === type).reduce((sum, slot) => sum + slot.count, 0);
  const chosen = banks.map((id) => bankById.get(id)).filter((bank): bank is QuestionBank => Boolean(bank));
  const mixAvailable = (type: QuestionType) => chosen.reduce((sum, bank) => sum + available(bank, type), 0);

  const pickKind = (next: AssessmentKind) => {
    setKind(next);
    if (next === "HOMEWORK") {
      setPaper(false);
      setLessons((current) => current.slice(0, 1));
    }
    setCountsTouched(false);
  };
  const toggleLesson = (id: string) => {
    setLessons((current) => (single ? [id] : current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    setBanksTouched(false);
    setCountsTouched(false);
  };
  const toggleUnit = (ids: string[]) => {
    const all = ids.every((id) => lessons.includes(id));
    setLessons((current) => (all ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]));
    setBanksTouched(false);
    setCountsTouched(false);
  };

  const suggestedTitle = () => {
    const names = lessons.map((id) => lessonTitle.get(id)).filter(Boolean) as string[];
    if (kind === "HOMEWORK") return names[0] ? t("titleHomework", { lesson: names[0] }) : "";
    if (kind === "FINAL") return courseTitle ? t("titleFinal", { course: courseTitle }) : "";
    if (kind === "UNIT") {
      const unit = curriculum.units.find((item) => item.lessons.some((lesson) => lessons.includes(lesson._id)));
      return unit?.title ? t("titleUnit", { unit: unit.title }) : names[0] ? t("titleQuiz", { lessons: names.slice(0, 2).join(t("and")) }) : "";
    }
    return names.length ? t("titleQuiz", { lessons: names.slice(0, 2).join(t("and")) + (names.length > 2 ? t("andMore", { count: names.length - 2 }) : "") }) : "";
  };
  const finalTitle = (titleTouched ? title : suggestedTitle()).trim();

  const suggestBanks = (): string[] => {
    const linked = [...new Set(lessons.flatMap((lesson) => banksOfLesson(lesson).map((bank) => bank._id)))];
    if (linked.length) return linked;
    return courseBanks.filter((bank) => bank.questions > 0 && (kind === "FINAL" || bank.lessons.length === 0)).map((bank) => bank._id);
  };
  const suggestCounts = (ids: string[]) => {
    const list = ids.map((id) => bankById.get(id)).filter((bank): bank is QuestionBank => Boolean(bank));
    const target = SUGGESTED_TOTAL[kind];
    const split = (avail: Counts, total: number): Counts => {
      const mcq = Math.min(avail.MCQ, Math.round(total * 0.7));
      const tf = Math.min(avail.TRUE_FALSE, total - mcq);
      return { MCQ: Math.min(avail.MCQ, total - tf), TRUE_FALSE: tf, ESSAY: 0 };
    };
    const availOf = (bank: QuestionBank): Counts => ({ MCQ: available(bank, "MCQ"), TRUE_FALSE: available(bank, "TRUE_FALSE"), ESSAY: available(bank, "ESSAY") });
    setMix(split({ MCQ: list.reduce((s, b) => s + available(b, "MCQ"), 0), TRUE_FALSE: list.reduce((s, b) => s + available(b, "TRUE_FALSE"), 0), ESSAY: 0 }, target));
    const each = list.length ? Math.max(1, Math.floor(target / list.length)) : 0;
    setByBank(Object.fromEntries(list.map((bank) => [bank._id, split(availOf(bank), each)])));
  };

  const goStep = (next: number) => {
    setError(null);
    if (next >= 1 && step === 0) {
      const ids = banksTouched ? banks : suggestBanks();
      if (!banksTouched) setBanks(ids);
      if (!countsTouched) suggestCounts(ids);
    }
    setStep(next);
  };
  const toggleBank = (id: string) => {
    setBanksTouched(true);
    const next = banks.includes(id) ? banks.filter((item) => item !== id) : [...banks, id];
    setBanks(next);
    if (!countsTouched) suggestCounts(next);
    else if (!byBank[id]) setByBank((current) => ({ ...current, [id]: EMPTY }));
  };

  const slots: BlueprintSlot[] = perBank
    ? chosen.flatMap((bank) => QUESTION_TYPES.map((type) => ({ type, difficulty: null, bank: bank._id, count: byBank[bank._id]?.[type] ?? 0 })))
    : QUESTION_TYPES.map((type) => ({ type, difficulty: null, bank: null, count: mix[type] }));
  const used = slots.filter((slot) => slot.count > 0);
  const total = used.reduce((sum, slot) => sum + slot.count, 0);
  const shortTypes = perBank
    ? chosen.flatMap((bank) => QUESTION_TYPES.filter((type) => (byBank[bank._id]?.[type] ?? 0) > available(bank, type)).map((type) => `${bank.name} · ${tExams(`type.${type}`)}`))
    : QUESTION_TYPES.filter((type) => mix[type] > mixAvailable(type)).map((type) => tExams(`type.${type}`));
  const perBankTotal = (bank: QuestionBank) =>
    perBank ? QUESTION_TYPES.reduce((sum, type) => sum + (byBank[bank._id]?.[type] ?? 0), 0) : null;

  const canNext0 = Boolean(course) && finalTitle.length > 0 && (kind === "FINAL" || lessons.length > 0);
  const canNext1 = chosen.length > 0 && total > 0 && shortTypes.length === 0;

  const submit = async () => {
    setError(null);
    try {
      const result = await save.mutateAsync({
        input: {
          title: finalTitle,
          kind: kind === "HOMEWORK" ? "HOMEWORK" : "EXAM",
          delivery: paper ? "PAPER" : "ONLINE",
          audience: "COURSE",
          course,
          ...(kind === "HOMEWORK" ? { lesson: lessons[0] } : { lessons, assessment: kind }),
          blueprint: { banks, forms, slots: used },
        },
      });
      const id = result.id;
      if (!id) throw new Error(result.message);
      await generate.mutateAsync({ exam: id }).catch(() => null);
      onClose();
      router.push(platformHref(subdomain, `${paper ? "/paper" : "/exams"}/${id}`));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const busy = save.isPending || generate.isPending;

  const steps = [
    { title: t("step1"), hint: t("step1Hint") },
    { title: t("step2"), hint: t("step2Hint") },
    { title: t("step3"), hint: t("step3Hint") },
  ];

  return (
    <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
      <DialogHeader className="px-6 pt-5 pb-3">
        <DialogTitle className="text-xl">{t(`title.${kind}`, { paper: paper ? 1 : 0 })}</DialogTitle>
        <DialogDescription>{t("subtitle")}</DialogDescription>
      </DialogHeader>

      <ol className="flex gap-2 overflow-x-auto border-b px-6 pb-3">
        {steps.map((item, index) => {
          const reachable = index <= step || (index === 1 && canNext0) || (index === 2 && canNext0 && canNext1);
          return (
            <li key={index} className="min-w-44 flex-1">
              <button
                type="button"
                disabled={!reachable}
                onClick={() => goStep(index)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start transition-colors disabled:opacity-50",
                  index === step ? "bg-primary/10 text-primary" : index < step ? "bg-muted/60 text-success" : "bg-muted/60 text-muted-foreground",
                )}
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-current text-xs font-bold tabular-nums">
                  {index < step ? <IconCheck className="size-3.5" aria-hidden="true" /> : format.number(index + 1)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{item.title}</span>
                  <span className="block truncate text-[11px] opacity-80">{item.hint}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        {step === 0 && (
          <div className="space-y-5">
            <section>
              <h3 className="mb-2 text-sm font-semibold">{t("kindLabel")}</h3>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                {KINDS.map((item) => {
                  const Icon = KIND_META[item].icon;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => pickKind(item)}
                      aria-pressed={kind === item}
                      className={cn(
                        "relative overflow-hidden rounded-xl border-[1.5px] bg-card p-3 text-start transition-colors hover:border-primary/40",
                        kind === item ? "border-primary bg-primary/5" : "border-border",
                      )}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Icon className={cn("size-5", KIND_META[item].tone)} aria-hidden="true" />
                        {t(`kind.${item}`)}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">{t(`kindHint.${item}`)}</span>
                      <span className={cn("absolute bottom-0 start-3 h-[3px] w-8 rounded-t", KIND_META[item].bar)} />
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">{t("course")}</span>
                <NativeSelect
                  value={course}
                  onChange={(event) => {
                    setCourse(event.target.value);
                    setLessons([]);
                    setBanks([]);
                    setBanksTouched(false);
                    setCountsTouched(false);
                  }}
                >
                  <option value="">{t("chooseCourse")}</option>
                  {(courses.data?.data ?? []).map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.title}
                    </option>
                  ))}
                </NativeSelect>
              </label>
              <div>
                <span className="mb-1.5 block text-sm font-semibold">{t("delivery")}</span>
                <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label={t("delivery")}>
                  {([false, true] as const).map((value) => {
                    const Icon = value ? IconScan : IconDeviceDesktop;
                    const disabled = value && kind === "HOMEWORK";
                    return (
                      <button
                        key={String(value)}
                        type="button"
                        role="radio"
                        aria-checked={paper === value}
                        disabled={disabled}
                        onClick={() => setPaper(value)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm transition-colors disabled:opacity-40",
                          paper === value ? "bg-card font-semibold shadow-sm" : "text-muted-foreground",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                        {value ? t("paper") : t("online")}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{kind === "HOMEWORK" ? t("homeworkOnline") : paper ? t("paperHint") : t("onlineHint")}</p>
              </div>
            </div>

            {course && (
              <section>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">{single ? t("lesson") : t("lessons")}</h3>
                  <span className="text-xs text-muted-foreground">{t(`lessonsHint.${kind}`)}</span>
                </div>
                {curriculum.isPending ? (
                  <Skeleton className="h-48 rounded-xl" />
                ) : !curriculum.units.length ? (
                  <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("noLessons")}</p>
                ) : (
                  <div className="overflow-hidden rounded-xl border">
                    {curriculum.units.map((unit) => {
                      const ids = unit.lessons.map((lesson) => lesson._id);
                      const all = ids.every((id) => lessons.includes(id));
                      const some = !all && ids.some((id) => lessons.includes(id));
                      return (
                        <div key={unit._id ?? "root"} className="border-t first:border-t-0">
                          <div className="flex items-center gap-2.5 bg-muted/50 px-3.5 py-2">
                            {!single && (
                              <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={all}
                                ref={(element) => {
                                  if (element) element.indeterminate = some;
                                }}
                                onChange={() => toggleUnit(ids)}
                                aria-label={t("wholeUnit")}
                              />
                            )}
                            <span className="text-sm font-semibold">{unit.title ?? t("rootLessons")}</span>
                            <span className="ms-auto text-xs text-muted-foreground">{t("lessonCount", { count: unit.lessons.length })}</span>
                          </div>
                          {unit.lessons.map((lesson) => {
                            const linked = banksOfLesson(lesson._id);
                            const questions = linked.reduce((sum, bank) => sum + bank.questions, 0);
                            return (
                              <label key={lesson._id} className="flex cursor-pointer items-center gap-2.5 border-t px-3.5 py-2 ps-9 text-sm hover:bg-primary/5">
                                <input
                                  type={single ? "radio" : "checkbox"}
                                  name="assessment-lesson"
                                  className="size-4 accent-primary"
                                  checked={lessons.includes(lesson._id)}
                                  onChange={() => toggleLesson(lesson._id)}
                                />
                                <span className="w-6 shrink-0 text-xs text-muted-foreground tabular-nums">{format.number(lesson.number)}</span>
                                <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                                {linked.length ? (
                                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                                    <IconBooks className="size-3.5" aria-hidden="true" />
                                    {t("bankQuestions", { count: questions })}
                                  </span>
                                ) : (
                                  <span className="shrink-0 text-xs text-warning">{t("noBank")}</span>
                                )}
                              </label>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{t("titleLabel")}</span>
              <Input
                value={titleTouched ? title : suggestedTitle()}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setTitleTouched(true);
                }}
                placeholder={t("titlePlaceholder")}
                maxLength={160}
              />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-xl bg-muted p-1" role="radiogroup" aria-label={t("modeLabel")}>
                  {([false, true] as const).map((value) => (
                    <button
                      key={String(value)}
                      type="button"
                      role="radio"
                      aria-checked={perBank === value}
                      onClick={() => setPerBank(value)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm transition-colors",
                        perBank === value ? "bg-card font-semibold shadow-sm" : "text-muted-foreground",
                      )}
                    >
                      {value ? <IconListCheck className="size-4" aria-hidden="true" /> : <IconArrowsShuffle className="size-4" aria-hidden="true" />}
                      {value ? t("modePerBank") : t("modeMix")}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-muted-foreground">{perBank ? t("modePerBankHint") : t("modeMixHint")}</span>
              </div>

              {allBanks.isPending ? (
                <Skeleton className="h-40 rounded-xl" />
              ) : !courseBanks.length ? (
                <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                  {t("noCourseBanks")}
                  <Link href={platformHref(subdomain, "/exams/banks")} onClick={onClose} className="font-medium text-primary hover:underline">
                    {t("goBanks")}
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {courseBanks.map((bank) => {
                    const on = banks.includes(bank._id);
                    const color = BANK_COLORS[Math.max(0, banks.indexOf(bank._id)) % BANK_COLORS.length];
                    const lessonNames = bank.lessons.map((id) => lessonTitle.get(id)).filter(Boolean).join(t("and"));
                    return (
                      <li key={bank._id} className={cn("rounded-xl border p-3.5 transition-colors", on ? "border-primary/40 bg-card" : "bg-muted/30")}>
                        <label className="flex cursor-pointer items-center gap-3">
                          <input type="checkbox" className="size-4 accent-primary" checked={on} onChange={() => toggleBank(bank._id)} />
                          <IconBooks className={cn("size-5 shrink-0", on ? "text-primary" : "text-muted-foreground")} aria-hidden="true" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{bank.name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {lessonNames ? t("bankOfLessons", { lessons: lessonNames }) : t("generalBank")} · {t("bankQuestions", { count: bank.questions })}
                            </span>
                          </span>
                          {on && perBankTotal(bank) !== null && (
                            <span className="shrink-0 text-sm text-muted-foreground">
                              {t("takes")} <b className="text-foreground tabular-nums">{format.number(perBankTotal(bank) ?? 0)}</b>
                            </span>
                          )}
                        </label>
                        {on && perBank && (
                          <div className="mt-3 grid grid-cols-3 gap-2 ps-7">
                            {QUESTION_TYPES.map((type) => (
                              <CountField
                                key={type}
                                label={tExams(`type.${type}`)}
                                value={byBank[bank._id]?.[type] ?? 0}
                                max={available(bank, type)}
                                onChange={(value) => {
                                  setCountsTouched(true);
                                  setByBank((current) => ({ ...current, [bank._id]: { ...(current[bank._id] ?? EMPTY), [type]: value } }));
                                }}
                              />
                            ))}
                          </div>
                        )}
                        {on && (
                          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                            <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.min(100, ((perBankTotal(bank) ?? 0) / Math.max(1, bank.questions)) * 100)}%` }} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {!perBank && chosen.length > 0 && (
                <div className="rounded-xl border bg-card p-3.5">
                  <p className="mb-2.5 text-sm font-semibold">{t("mixCounts", { count: chosen.length })}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {QUESTION_TYPES.map((type) => (
                      <CountField
                        key={type}
                        label={tExams(`type.${type}`)}
                        value={mix[type]}
                        max={mixAvailable(type)}
                        onChange={(value) => {
                          setCountsTouched(true);
                          setMix((current) => ({ ...current, [type]: value }));
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <aside className="h-fit rounded-2xl border bg-card p-4 lg:sticky lg:top-0">
              <p className="text-sm font-semibold">{t("summaryTitle")}</p>
              <p className="mt-1 text-4xl font-bold tabular-nums">{format.number(total)}</p>
              <p className="text-xs text-muted-foreground">{t("summaryHint")}</p>
              {perBank && total > 0 && (
                <>
                  <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-muted">
                    {chosen.map((bank, index) => (
                      <div key={bank._id} className={BANK_COLORS[index % BANK_COLORS.length]} style={{ width: `${((perBankTotal(bank) ?? 0) / total) * 100}%` }} />
                    ))}
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {chosen.map((bank, index) => (
                      <li key={bank._id} className="flex items-center gap-1.5">
                        <span className={cn("size-2 rounded-sm", BANK_COLORS[index % BANK_COLORS.length])} />
                        <span className="min-w-0 flex-1 truncate">{bank.name}</span>
                        <span className="tabular-nums">{format.number(perBankTotal(bank) ?? 0)}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <div className="mt-3 space-y-2 border-t pt-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">{t("forms")}</span>
                  <div className="inline-flex rounded-lg bg-muted p-0.5">
                    {[1, 2, 3, 4].map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setForms(value)}
                        className={cn("w-8 rounded-md py-0.5 text-sm tabular-nums", forms === value ? "bg-card font-semibold shadow-sm" : "text-muted-foreground")}
                      >
                        {format.number(value)}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">{t("formsHint")}</p>
              </div>
              {shortTypes.length > 0 ? (
                <p className="mt-3 flex gap-2 rounded-lg bg-warning/10 p-2.5 text-xs text-warning">
                  <IconAlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                  {t("short", { list: shortTypes.join(t("and")) })}
                </p>
              ) : total > 0 ? (
                <p className="mt-3 flex gap-2 rounded-lg bg-success/10 p-2.5 text-xs text-success">
                  <IconCheck className="size-4 shrink-0" aria-hidden="true" />
                  {t("enough")}
                </p>
              ) : null}
            </aside>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Review label={t("reviewKind")} value={`${t(`kind.${kind}`)} · ${paper ? t("paper") : t("online")}`} />
              <Review label={t("titleLabel")} value={finalTitle} />
              <Review label={t("course")} value={courseTitle} />
              <Review
                label={single ? t("lesson") : t("lessons")}
                value={
                  lessons.length
                    ? lessons.length > 3
                      ? t("lessonCount", { count: lessons.length })
                      : lessons.map((id) => lessonTitle.get(id)).join(t("and"))
                    : t("wholeCourse")
                }
              />
              <Review label={t("reviewBanks")} value={chosen.map((bank) => (perBank ? `${bank.name} (${format.number(perBankTotal(bank) ?? 0)})` : bank.name)).join(t("and"))} />
              <Review label={t("reviewQuestions")} value={t("reviewQuestionsValue", { count: total, forms })} />
            </div>
            <p className="rounded-xl bg-primary/5 p-3.5 text-sm text-primary">{t("nextHint")}</p>
            {error && <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-3.5">
        <span className="text-xs text-muted-foreground">{t("stepOf", { step: step + 1, total: 3 })}</span>
        <div className="flex gap-2">
          {step > 0 ? (
            <Button variant="outline" onClick={() => goStep(step - 1)} disabled={busy}>
              {t("back")}
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose}>
              {tExams("cancel")}
            </Button>
          )}
          {step < 2 ? (
            <Button onClick={() => goStep(step + 1)} disabled={step === 0 ? !canNext0 : !canNext1}>
              {t("next")}
            </Button>
          ) : (
            <Button onClick={submit} disabled={busy}>
              {busy && <Spinner data-icon="inline-start" />}
              {busy ? t("creating") : t("createAndOpen")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function CountField({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (value: number) => void }) {
  const t = useTranslations("exams.create");
  const over = value > max;
  return (
    <label className="block rounded-lg border bg-background px-2.5 py-2">
      <span className="block truncate text-xs text-muted-foreground">{label}</span>
      <input
        type="number"
        min={0}
        dir="ltr"
        inputMode="numeric"
        value={value || ""}
        placeholder="0"
        onChange={(event) => onChange(Math.max(0, Math.floor(Number(event.target.value) || 0)))}
        className={cn("w-full bg-transparent text-lg font-semibold tabular-nums outline-none", over && "text-destructive")}
      />
      <span className={cn("block text-[11px] tabular-nums", over ? "text-destructive" : "text-muted-foreground")}>{t("of", { count: max })}</span>
    </label>
  );
}

function Review({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-semibold">{value || "—"}</p>
    </div>
  );
}
