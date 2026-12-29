"use client";

import { useState } from "react";
import {
  type TablerIcon,
  IconChevronDown,
  IconCircleCheck,
  IconEye,
  IconPlayerPause,
  IconSchool,
  IconShoppingCartOff,
  IconUsers,
} from "@easy-edu/icons";
import { cn } from "cn";
import { useFormatter, useTranslations } from "next-intl";

import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";

import { type CoursePerformance, useCoursesPerformance } from "../_hooks/use-courses-performance";
import type { AnalyticsPeriod } from "../_hooks/use-platform-analytics";
import { CourseLearners } from "./course-learners";

const TOTALS: {
  key: "viewers" | "viewersNotEnrolled" | "inProgress" | "completed";
  icon: TablerIcon;
  }[] = [
  { key: "viewers", icon: IconEye },
  { key: "viewersNotEnrolled", icon: IconShoppingCartOff },
  { key: "inProgress", icon: IconPlayerPause },
  { key: "completed", icon: IconCircleCheck },
];

export function CoursesView({ period }: { period: AnalyticsPeriod }) {
  const t = useTranslations("analytics.courses");
  const tp = useTranslations("analytics");
  const format = useFormatter();

  const [open, setOpen] = useState<string | null>(null);

  const { data, isPending, isError, isPlaceholderData } = useCoursesPerformance(period);

  const total = (key: (typeof TOTALS)[number]["key"]) => (data ?? []).reduce((sum, row) => sum + row[key], 0);

  return (
    <div className="space-y-5">
      <p className="text-xs text-muted-foreground">{t("periodHint")}</p>

      {isError ? (
        <p className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">{tp("error")}</p>
      ) : isPending || !data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {TOTALS.map((item) => (
              <Skeleton key={item.key} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : data.length === 0 ? (
        <p className="rounded-2xl border border-dashed bg-card p-6 text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <div className={cn("space-y-5 transition-opacity", isPlaceholderData && "opacity-60")}>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {TOTALS.map(({ key, icon: Icon }) => (
              <div key={key} className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-4 sm:flex-row">
                <Icon className="size-6 shrink-0 text-icon" aria-hidden="true" />
                <div className="min-w-0">
                  <dd className="text-2xl font-semibold tabular-nums leading-[1.4]">{format.number(total(key))}</dd>
                  <dt className="text-sm font-medium">{t(`total.${key}`)}</dt>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t(`totalHint.${key}`)}</p>
                </div>
              </div>
            ))}
          </dl>

          <ul className="space-y-5">
            {data.map((row) => (
              <CourseCard
                key={row.course._id}
                row={row}
                open={open === row.course._id}
                onToggle={() => setOpen((current) => (current === row.course._id ? null : row.course._id))}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function CourseCard({ row, open, onToggle }: { row: CoursePerformance; open: boolean; onToggle: () => void }) {
  const t = useTranslations("analytics.courses");
  const tp = useTranslations("analytics");
  const format = useFormatter();

  const percent = (part: number, whole: number) =>
    whole > 0 ? format.number(part / whole, { style: "percent", maximumFractionDigits: 0 }) : null;

  const free = row.course.access === "FREE";
  const entered = row.viewers - row.viewersNotEnrolled;
  const rate = row.students > 0 ? Math.round((row.completed / row.students) * 100) : null;

  const students = [
    { key: "completed", value: row.completed, dot: "bg-success" },
    { key: "inProgress", value: row.inProgress, dot: "bg-primary" },
    { key: "notStarted", value: row.notStarted, dot: "bg-muted-foreground/30" },
  ] as const;

  const panel = `learners-${row.course._id}`;

  return (
    <li className="overflow-hidden rounded-3xl border bg-card shadow-xs">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 pt-5">
        <IconSchool className="size-6 shrink-0 text-icon" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold">{row.course.title}</h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span>{free ? t("free") : t("paid")}</span>
            <span aria-hidden="true">·</span>
            <span>{t("lessons", { count: row.lessons })}</span>
            {row.course.status === "DRAFT" && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">{t("draft")}</span>
            )}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-muted/40 p-4">
          <PanelTitle icon={IconEye} title={t("visitsTitle")} badge={tp(`period.${row.period}`)} />

          {row.viewers === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("noVisits")}</p>
          ) : (
            <>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tabular-nums leading-[1.3]">{format.number(row.viewers)}</span>
                <span className="text-sm text-muted-foreground">{t("viewers")}</span>
              </p>

              <span className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                {entered > 0 && (
                  <span className="block h-full bg-primary" style={{ width: `${(entered / row.viewers) * 100}%` }} />
                )}
                {row.viewersNotEnrolled > 0 && (
                  <span
                    className="block h-full bg-warning/70"
                    style={{ width: `${(row.viewersNotEnrolled / row.viewers) * 100}%` }}
                  />
                )}
              </span>

              <dl className="mt-3 space-y-1.5">
                <LegendRow
                  dot="bg-primary"
                  label={free ? t("enteredFree") : t("entered")}
                  value={format.number(entered)}
                  note={percent(entered, row.viewers)}
                />
                <LegendRow
                  dot="bg-warning/70"
                  label={free ? t("notEnteredFree") : t("notEntered")}
                  value={format.number(row.viewersNotEnrolled)}
                  note={percent(row.viewersNotEnrolled, row.viewers)}
                  strong
                />
              </dl>

              {row.viewersNotEnrolled > 0 && (
                <p className="mt-3 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                  {t(free ? "visitsStoryFree" : "visitsStory", { left: row.viewersNotEnrolled, viewers: row.viewers })}
                </p>
              )}
            </>
          )}
        </section>

        <section className="rounded-2xl bg-muted/40 p-4">
          <PanelTitle icon={IconUsers} title={t("studentsTitle")} badge={t("now")} />

          {row.students === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("noStudents")}</p>
          ) : (
            <>
              <div className="mt-4 flex items-center gap-5">
                <CompletionRing percent={rate ?? 0} label={t("completionRate")} />

                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2">
                    <span className="text-3xl font-semibold tabular-nums leading-[1.3]">
                      {format.number(row.students)}
                    </span>
                    <span className="text-sm text-muted-foreground">{t("students")}</span>
                  </p>
                  <dl className="mt-2 space-y-1.5">
                    {students.map((item) => (
                      <LegendRow
                        key={item.key}
                        dot={item.dot}
                        label={t(item.key)}
                        value={format.number(item.value)}
                        note={percent(item.value, row.students)}
                        strong={item.key === "inProgress"}
                      />
                    ))}
                  </dl>
                </div>
              </div>

              {row.inProgress > 0 && (
                <p className="mt-3 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                  {t("studentsStory", { stuck: row.inProgress })}
                </p>
              )}
            </>
          )}
        </section>
      </div>

      {row.started > 0 && (
        <>
          <div className="px-5 pb-5">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panel}
              onClick={onToggle}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium transition-colors",
                open
                  ? "border-primary/40 bg-secondary/60 text-primary"
                  : "hover:border-primary/40 hover:bg-secondary/50",
              )}
            >
              <span className="min-w-0">
                <span className="block">{t("learnersToggle")}</span>
                <span className="block text-xs font-normal text-muted-foreground">{t("learnersToggleHint")}</span>
              </span>
              <IconChevronDown
                className={cn("size-5 shrink-0 transition-transform", open && "rotate-180")}
                aria-hidden="true"
              />
            </button>
          </div>
          {open && (
            <div id={panel} className="border-t bg-muted/30 p-5">
              <CourseLearners course={row.course._id} />
            </div>
          )}
        </>
      )}
    </li>
  );
}

function PanelTitle({ icon: Icon, title, badge }: { icon: TablerIcon; title: string; badge: string }) {
  return (
    <header className="flex items-center justify-between gap-3">
      <h4 className="flex min-w-0 items-center gap-2 text-sm font-semibold">
        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="truncate">{title}</span>
      </h4>
      <span className="shrink-0 rounded-full border bg-card px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
        {badge}
      </span>
    </header>
  );
}

function LegendRow({
  dot,
  label,
  value,
  note,
  strong,
}: {
  dot: string;
  label: string;
  value: string;
  note?: string | null;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={cn("size-2.5 shrink-0 rounded-full", dot)} aria-hidden="true" />
      <dt className={cn("min-w-0 flex-1 truncate", strong ? "font-medium" : "text-muted-foreground")}>{label}</dt>
      <dd className="flex items-baseline gap-1.5 tabular-nums">
        <span className="font-semibold">{value}</span>
        {note && <span className="w-9 text-end text-xs text-muted-foreground">{note}</span>}
      </dd>
    </div>
  );
}

function CompletionRing({ percent, label }: { percent: number; label: string }) {
  const format = useFormatter();
  const size = 92;
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className="text-success transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <span className="absolute text-center">
        <span className="block text-xl font-semibold tabular-nums leading-none">
          {format.number(percent / 100, { style: "percent" })}
        </span>
        <span className="mt-1 block text-[10px] leading-none text-muted-foreground">{label}</span>
      </span>
    </span>
  );
}
