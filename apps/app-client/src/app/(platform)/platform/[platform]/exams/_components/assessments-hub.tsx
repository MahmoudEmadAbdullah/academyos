"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { IconChecklist, IconPlus, IconScan, IconSearch } from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useNow, useTranslations } from "next-intl";

import { Badge } from "@academyos/frontend-shared/components/ui/badge";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";
import { platformHref } from "@/lib/utils/platform-path";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import { type AssessmentKind, type Exam, type ExamPhase, examPhase } from "../_hooks/types";
import { useExams } from "../_hooks/use-exams";
import { useQuestionBanks } from "../_hooks/use-question-banks";
import { type AssessmentPreset, CreateAssessmentDialog, KIND_META } from "./create-assessment-dialog";
import { PHASE_VARIANT } from "./exams-view";

type Filter = "ALL" | AssessmentKind | "PAPER";
const FILTERS: Filter[] = ["ALL", "HOMEWORK", "QUIZ", "UNIT", "FINAL", "PAPER"];
const CREATE_KINDS: AssessmentKind[] = ["HOMEWORK", "QUIZ", "UNIT", "FINAL"];

const kindOf = (exam: Exam): AssessmentKind | null => (exam.kind === "HOMEWORK" ? "HOMEWORK" : exam.assessment);

export function AssessmentsHub() {
  const t = useTranslations("exams.hub");
  const tExams = useTranslations("exams");
  const tCreate = useTranslations("exams.create");
  const format = useFormatter();
  const now = useNow({ updateInterval: 60_000 });
  const params = useSearchParams();
  const { subdomain, can } = usePlatform();
  const exams = useExams();
  const courses = usePlatformCourses({ limit: 100 });
  const banks = useQuestionBanks();
  const editable = can("PLATFORM_EXAMS_WRITE");

  const initial = params.get("create")?.toUpperCase() as AssessmentKind | undefined;
  const [preset, setPreset] = useState<AssessmentPreset | null>(
    editable && initial && CREATE_KINDS.includes(initial) ? { kind: initial, paper: params.get("paper") === "1", course: params.get("course") } : null,
  );
  const [filter, setFilter] = useState<Filter>("ALL");
  const [course, setCourse] = useState("");
  const [phase, setPhase] = useState<ExamPhase | "">("");
  const [search, setSearch] = useState("");

  const courseTitle = useMemo(() => new Map((courses.data?.data ?? []).map((item) => [item._id, item.title])), [courses.data]);
  const bankName = useMemo(() => new Map((banks.data ?? []).map((item) => [item._id, item.name])), [banks.data]);
  const all = useMemo(() => exams.data ?? [], [exams.data]);
  const at = now.getTime();

  const matches = (exam: Exam, by: Filter) =>
    by === "ALL" ? true : by === "PAPER" ? exam.delivery === "PAPER" : kindOf(exam) === by && exam.delivery !== "PAPER";
  const rows = all.filter(
    (exam) =>
      matches(exam, filter) &&
      (!course || exam.course === course) &&
      (!phase || examPhase(exam, at) === phase) &&
      (!search.trim() || exam.title.toLowerCase().includes(search.trim().toLowerCase())),
  );

  const week = at + 7 * 86_400_000;
  const open = all.filter((exam) => examPhase(exam, at) === "OPEN");
  const scheduled = all.filter((exam) => examPhase(exam, at) === "SCHEDULED" && exam.opensAt && new Date(exam.opensAt).getTime() <= week);
  const toReview = all.reduce((sum, exam) => sum + exam.counts.toReview, 0);
  const ready = all.filter(
    (exam) => exam.status !== "DRAFT" && exam.resultPolicy !== "IMMEDIATE" && !exam.resultsOpen && exam.counts.submitted > 0 && exam.counts.toReview === 0,
  );
  const nextOpen = [...scheduled].sort((a, b) => new Date(a.opensAt!).getTime() - new Date(b.opensAt!).getTime())[0];

  const count = (by: Filter) => all.filter((exam) => matches(exam, by)).length;
  const href = (exam: Exam) => platformHref(subdomain, `${exam.delivery === "PAPER" ? "/paper" : "/exams"}/${exam._id}`);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        {editable && (
          <Button onClick={() => setPreset({ kind: "QUIZ" })}>
            <IconPlus data-icon="inline-start" />
            {t("create")}
          </Button>
        )}
      </header>

      {editable && (
        <section aria-label={t("createRow")} className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {CREATE_KINDS.map((item) => {
            const Icon = KIND_META[item].icon;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setPreset({ kind: item })}
                className="group relative overflow-hidden rounded-2xl border bg-card p-4 text-start transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <IconPlus className="absolute end-3.5 top-3.5 size-4 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
                <Icon className={cn("size-6", KIND_META[item].tone)} aria-hidden="true" />
                <span className="mt-2.5 block font-semibold">{tCreate(`kind.${item}`)}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{tCreate(`kindHint.${item}`)}</span>
                <span className={cn("absolute bottom-0 start-4 h-[3px] w-9 rounded-t", KIND_META[item].bar)} />
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setPreset({ kind: "UNIT", paper: true })}
            className="group relative overflow-hidden rounded-2xl border bg-card p-4 text-start transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          >
            <IconPlus className="absolute end-3.5 top-3.5 size-4 text-muted-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
            <IconScan className="size-6 text-muted-foreground" aria-hidden="true" />
            <span className="mt-2.5 block font-semibold">{t("paperCard")}</span>
            <span className="mt-0.5 block text-xs text-muted-foreground">{t("paperCardHint")}</span>
            <span className="absolute bottom-0 start-4 h-[3px] w-9 rounded-t bg-slate-500" />
          </button>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t("statOpen")} value={exams.isPending ? null : format.number(open.length)} hint={t("statOpenHint", { homework: open.filter((exam) => exam.kind === "HOMEWORK").length })} />
        <Stat
          label={t("statScheduled")}
          value={exams.isPending ? null : format.number(scheduled.length)}
          hint={nextOpen ? t("statNext", { when: format.dateTime(new Date(nextOpen.opensAt!), { weekday: "long", hour: "numeric", minute: "2-digit" }) }) : t("statNone")}
        />
        <Stat label={t("statReview")} value={exams.isPending ? null : format.number(toReview)} hint={t("statReviewHint")} alert={toReview > 0} />
        <Stat label={t("statReady")} value={exams.isPending ? null : format.number(ready.length)} hint={ready[0]?.title ?? t("statNone")} />
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="flex flex-wrap gap-1 rounded-full bg-muted p-1" role="tablist" aria-label={t("filterLabel")}>
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={filter === item}
                onClick={() => setFilter(item)}
                className={cn(
                  "rounded-full px-3 py-1 text-sm transition-colors",
                  filter === item ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(`filter.${item}`)}
                <span className="ms-1 text-xs tabular-nums text-muted-foreground">{format.number(count(item))}</span>
              </button>
            ))}
          </div>
          <div className="relative min-w-44 flex-1 sm:max-w-72">
            <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="ps-9" />
          </div>
          <NativeSelect value={course} onChange={(event) => setCourse(event.target.value)} className="w-auto" aria-label={t("course")}>
            <option value="">{t("allCourses")}</option>
            {(courses.data?.data ?? []).map((item) => (
              <option key={item._id} value={item._id}>
                {item.title}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={phase} onChange={(event) => setPhase(event.target.value as ExamPhase | "")} className="w-auto" aria-label={t("status")}>
            <option value="">{t("allStatuses")}</option>
            {(["DRAFT", "SCHEDULED", "OPEN", "CLOSED"] as const).map((item) => (
              <option key={item} value={item}>
                {tExams(`phase.${item}`)}
              </option>
            ))}
          </NativeSelect>
        </div>

        {exams.isPending ? (
          <div className="space-y-2 p-3">
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : exams.error ? (
          <p className="p-6 text-sm text-muted-foreground">{tExams("loadError")}</p>
        ) : !rows.length ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <IconChecklist className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">{all.length ? t("emptyFiltered") : t("emptyTitle")}</p>
            <p className="max-w-sm text-sm text-muted-foreground">{all.length ? t("emptyFilteredHint") : t("emptyHint")}</p>
          </div>
        ) : (
          <ul className="divide-y">
            {rows.map((exam) => {
              const kind = kindOf(exam);
              const current = examPhase(exam, at);
              const bankIds = exam.blueprint.banks?.length ? exam.blueprint.banks : exam.blueprint.bank ? [exam.blueprint.bank] : [];
              const lessonCount = exam.kind === "HOMEWORK" ? (exam.lesson ? 1 : 0) : exam.lessons.length;
              return (
                <li key={exam._id}>
                  <Link href={href(exam)} className="grid grid-cols-1 items-center gap-x-4 gap-y-2 px-4 py-3 transition-colors hover:bg-muted/40 md:grid-cols-[minmax(0,1.6fr)_8.5rem_minmax(0,1fr)_7rem_9rem]">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{exam.title}</span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                        <span>{exam.course ? (courseTitle.get(exam.course) ?? t("course")) : t("allStudents")}</span>
                        {lessonCount > 0 && (
                          <>
                            <span aria-hidden="true">‹</span>
                            <span>{t("lessons", { count: lessonCount })}</span>
                          </>
                        )}
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-1">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium",
                          kind ? KIND_META[kind].tone : "text-muted-foreground",
                        )}
                      >
                        {kind ? tCreate(`kind.${kind}`) : t("legacyExam")}
                      </span>
                      {exam.delivery === "PAPER" && <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{t("paper")}</span>}
                    </span>
                    <span className="flex min-w-0 flex-wrap gap-1">
                      {bankIds.length ? (
                        bankIds.slice(0, 3).map((id) => (
                          <span key={id} className="max-w-40 truncate rounded-md border bg-muted/40 px-1.5 text-xs">
                            {bankName.get(id) ?? "—"}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">{t("noBanks")}</span>
                      )}
                      {bankIds.length > 3 && <span className="text-xs text-muted-foreground">+{format.number(bankIds.length - 3)}</span>}
                    </span>
                    <span className="text-sm tabular-nums text-muted-foreground">
                      {t("questionsScore", { questions: exam.counts.questions, score: exam.counts.totalScore })}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={PHASE_VARIANT[current]}>{tExams(`phase.${current}`)}</Badge>
                      {exam.counts.toReview > 0 && <Badge variant="warning">{tExams("list.toReview", { count: exam.counts.toReview })}</Badge>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <CreateAssessmentDialog open={Boolean(preset)} onOpenChange={(value) => !value && setPreset(null)} preset={preset ?? undefined} />
    </div>
  );
}

function Stat({ label, value, hint, alert }: { label: string; value: string | null; hint: string; alert?: boolean }) {
  return (
    <div className="rounded-2xl border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      {value === null ? <Skeleton className="mt-1.5 h-8 w-12" /> : <p className={cn("mt-0.5 text-2xl font-bold tabular-nums", alert && "text-warning")}>{value}</p>}
      <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
