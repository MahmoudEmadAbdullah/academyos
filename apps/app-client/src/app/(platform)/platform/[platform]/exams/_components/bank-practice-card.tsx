"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useFormatter, useTranslations } from "next-intl";
import { type TablerIcon, IconAlertTriangle, IconBarbell, IconFlame, IconMailForward, IconPercentage, IconTargetArrow, IconUsers } from "@easy-edu/icons";
import { cn } from "cn";

import { usePlatform } from "@/components/providers/components/platform.provider";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { Switch } from "@academyos/frontend-shared/components/ui/switch";
import { useFetch } from "@/hooks/core/use-fetch";

import { usePlatformCourses } from "../../courses/_hooks/use-platform-courses";
import SAVE_PRACTICE_REMINDER from "../_graphql/mutations/save-practice-reminder";
import SAVE_QUESTION_BANK from "../_graphql/mutations/save-question-bank";
import BANK_PRACTICE_STATS from "../_graphql/queries/bank-practice-stats";
import type { QuestionBank } from "../_hooks/types";
import { useExamAction } from "../_hooks/use-exam-action";

type Stats = {
  students: number;
  activeStudents: number;
  answers: number;
  accuracy: number | null;
  hardest: { question: string; text: string; answers: number; percent: number }[];
  weakTopics: { tag: string; answers: number; percent: number }[];
};

const barTone = (percent: number) => (percent >= 70 ? "bg-success" : percent >= 40 ? "bg-warning" : "bg-destructive");

export function BankPracticeCard({ bank }: { bank: QuestionBank }) {
  const t = useTranslations("exams.practice");
  const format = useFormatter();
  const fetchQuery = useFetch();
  const { subdomain, can } = usePlatform();
  const editable = can("PLATFORM_EXAMS_WRITE");
  const courses = usePlatformCourses({ limit: 100 });
  const save = useExamAction(SAVE_QUESTION_BANK, ["question-banks", "bank-practice-stats"]);
  const [course, setCourse] = useState(bank.practiceCourse ?? "");

  const stats = useQuery({
    queryKey: ["bank-practice-stats", subdomain, bank._id],
    enabled: bank.practiceEnabled,
    queryFn: () =>
      fetchQuery<{ bankPracticeStats: { stats: Stats; remind: boolean } }>({ query: BANK_PRACTICE_STATS, variables: { bank: bank._id } }).then(
        (data) => ({ ...data.bankPracticeStats.stats, remind: data.bankPracticeStats.remind }),
      ),
  });
  const remind = useExamAction<{ enabled: boolean }>(SAVE_PRACTICE_REMINDER, ["bank-practice-stats"]);

  const objective = bank.slots.filter((slot) => slot.type !== "ESSAY").reduce((sum, slot) => sum + slot.count, 0);
  const enabled = bank.practiceEnabled;
  const dirty = enabled && course !== (bank.practiceCourse ?? "");

  const tiles: { key: string; icon: TablerIcon; value: string }[] = [
    { key: "students", icon: IconUsers, value: format.number(stats.data?.students ?? 0) },
    { key: "active", icon: IconFlame, value: format.number(stats.data?.activeStudents ?? 0) },
    { key: "answers", icon: IconTargetArrow, value: format.number(stats.data?.answers ?? 0) },
    {
      key: "accuracy",
      icon: IconPercentage,
      value: stats.data?.accuracy == null ? "—" : format.number(stats.data.accuracy / 100, { style: "percent" }),
    },
  ];

  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card shadow-xs transition-colors", enabled && "border-primary/40")}>
      <header className="relative isolate flex flex-wrap items-start justify-between gap-3 p-4 sm:p-5">
        {enabled && <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-l from-primary/8 to-transparent" />}
        <div className="flex min-w-0 items-start gap-3">
          <IconBarbell className={cn("size-6 shrink-0 transition-colors", enabled ? "text-primary" : "text-icon")} aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <h2 className="font-semibold">{t("title")}</h2>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{t("subtitle")}</p>
            <p className="text-xs text-muted-foreground">{t("objectiveCount", { count: objective })}</p>
          </div>
        </div>
        <Switch
          checked={enabled}
          disabled={!editable || save.isPending || (!enabled && (!course || objective === 0))}
          aria-label={t("title")}
          onCheckedChange={(next) => save.mutate({ input: { bank: bank._id, practiceEnabled: next, ...(next ? { practiceCourse: course } : {}) } })}
        />
      </header>

      <div className="space-y-4 border-t p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,18rem)_auto] sm:items-end">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">{t("course")}</span>
            <NativeSelect value={course} disabled={!editable} onChange={(event) => setCourse(event.target.value)}>
              <option value="" disabled>
                {courses.isPending ? t("loadingCourses") : t("chooseCourse")}
              </option>
              {courses.data?.data.map((row) => (
                <option key={row._id} value={row._id}>
                  {row.title}
                </option>
              ))}
            </NativeSelect>
          </label>
          {dirty && (
            <Button variant="outline" disabled={save.isPending} onClick={() => save.mutate({ input: { bank: bank._id, practiceCourse: course } })}>
              {save.isPending && <Spinner data-icon="inline-start" />}
              {t("saveCourse")}
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{enabled ? t("courseHintOn") : objective === 0 ? t("noObjective") : t("courseHintOff")}</p>

        <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/[0.06] p-3 text-xs leading-relaxed">
          <IconAlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          {t("warning")}
        </p>

        {save.error && <p className="text-sm text-destructive">{save.error.message}</p>}

        {enabled && (
          <>
            <div className="flex items-start justify-between gap-3 rounded-xl border p-3">
              <div className="flex min-w-0 items-start gap-2.5">
                <IconMailForward className="size-6 shrink-0 text-icon" aria-hidden="true" />
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">{t("remind.title")}</p>
                  <p className="text-xs leading-relaxed text-muted-foreground">{t("remind.hint")}</p>
                </div>
              </div>
              <Switch
                checked={stats.data?.remind ?? false}
                disabled={!editable || !stats.data || remind.isPending}
                aria-label={t("remind.title")}
                onCheckedChange={(next) => remind.mutate({ enabled: next })}
              />
            </div>
            {remind.error && <p className="text-sm text-destructive">{remind.error.message}</p>}

            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {tiles.map(({ key, icon: Icon, value }) => (
                <div key={key} className="rounded-xl border p-3">
                  <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
                    <span className="truncate">{t(`tile.${key}`)}</span>
                  </dt>
                  <dd className="mt-2 text-xl font-semibold tabular-nums leading-[1.5]">{stats.isPending ? "…" : value}</dd>
                </div>
              ))}
            </dl>

            {stats.data && stats.data.answers === 0 && <p className="text-sm text-muted-foreground">{t("noActivity")}</p>}

            {stats.data && (stats.data.weakTopics.length > 0 || stats.data.hardest.length > 0) && (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {stats.data.weakTopics.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-muted-foreground">{t("weakTopics")}</h3>
                    <ul className="space-y-2.5">
                      {stats.data.weakTopics.map((topic) => (
                        <li key={topic.tag} className="space-y-1">
                          <div className="flex items-baseline justify-between gap-2 text-sm">
                            <span className="truncate font-medium">{topic.tag}</span>
                            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{format.number(topic.percent / 100, { style: "percent" })}</span>
                          </div>
                          <span className="block h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                            <span className={cn("block h-full rounded-full", barTone(topic.percent))} style={{ width: `${Math.max(topic.percent, 3)}%` }} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {stats.data.hardest.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-muted-foreground">{t("hardest")}</h3>
                    <ul className="space-y-1.5">
                      {stats.data.hardest.map((row) => (
                        <li key={row.question} className="flex items-center gap-2.5 rounded-xl border p-2.5 text-sm">
                          <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg text-[11px] font-semibold text-white tabular-nums", barTone(row.percent))}>
                            {format.number(row.percent / 100, { style: "percent" })}
                          </span>
                          <span className="line-clamp-2 min-w-0 flex-1">{row.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
