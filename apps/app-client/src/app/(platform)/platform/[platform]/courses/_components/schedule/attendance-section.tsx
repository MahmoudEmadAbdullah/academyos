"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconFileText, IconPrinter } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";

import type { SheetCell, SheetSession, SheetStudent, summarizeCells } from "../../_hooks/use-attendance";
import { AttendanceMark } from "./attendance-mark";
import { InstructorTag } from "./instructor-tag";

export type SheetSectionRow = { student: SheetStudent; cells: Map<string, SheetCell>; summary: ReturnType<typeof summarizeCells> };

export type SheetSection = {
  key: string;
  title: string;
  subtitle: string | null;
  instructors: string[];
  sessions: SheetSession[];
  rows: SheetSectionRow[];
  rate: number | null;
  absences: number;
};

type Sort = "name" | "lowest" | "absences";
type Filter = "all" | "absent" | "low";

const PAGE = 25;
const LOW_RATE = 0.75;

const rateTone = (rate: number | null) => (rate === null ? "text-muted-foreground" : rate >= 0.85 ? "text-emerald-600" : rate >= 0.65 ? "text-amber-600" : "text-red-600");
const rateBar = (rate: number | null) => (rate === null ? "" : rate >= 0.85 ? "bg-emerald-500" : rate >= 0.65 ? "bg-amber-400" : "bg-red-500");

const FIXED_WIDTH = 224 + 104 + 64 + 64 + 144 + 40;
const SESSION_MIN = 60;

const HEAD = "border-b border-primary/10 bg-[color-mix(in_oklab,var(--primary)_7%,var(--card))] text-foreground text-xs font-semibold";

export function AttendanceSection({
  section,
  open,
  collapsible,
  onToggle,
  onPrint,
  onReports,
  onReport,
}: {
  section: SheetSection;
  open: boolean;
  collapsible: boolean;
  onToggle: () => void;
  onPrint: () => void;
  onReports: (students: SheetStudent[]) => void;
  onReport: (student: SheetStudent) => void;
}) {
  const t = useTranslations("attendance.sheets");
  const ta = useTranslations("attendance");
  const format = useFormatter();
  const [sort, setSort] = useState<Sort>("name");
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const list = section.rows.filter((row) =>
      filter === "absent" ? row.summary.absent > 0 : filter === "low" ? row.summary.rate !== null && row.summary.rate < LOW_RATE : true,
    );
    if (sort === "lowest") return [...list].sort((a, b) => (a.summary.rate ?? 2) - (b.summary.rate ?? 2));
    if (sort === "absences") return [...list].sort((a, b) => b.summary.absent - a.summary.absent);
    return list;
  }, [section.rows, sort, filter]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE, current * PAGE + PAGE);

  const weekday = (iso: string) => format.dateTime(new Date(iso), { weekday: "short" });
  const date = (iso: string) => format.dateTime(new Date(iso), { day: "numeric", month: "numeric" });
  const empty = section.rows.length === 0;

  const head = (
    <>
      <span aria-hidden="true" className="h-6 w-1 shrink-0 rounded-full bg-primary" />
      <span className="min-w-0 font-semibold">{section.title}</span>
      {section.instructors.map((name) => (
        <InstructorTag key={name} name={name} />
      ))}
    </>
  );

  return (
    <section className="overflow-hidden rounded-2xl border border-primary/15 bg-card">
      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3", open && "border-b border-primary/10 bg-primary/[0.04]")}>
        {collapsible && !empty ? (
          <button type="button" onClick={onToggle} aria-expanded={open} className="flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-x-3 gap-y-1.5 text-start">
            <IconChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90 rtl:rotate-90")} />
            {head}
          </button>
        ) : (
          <div className="flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-x-3 gap-y-1.5">{head}</div>
        )}

        <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <Stat label={t("stats.sessions")} value={format.number(section.sessions.length)} />
          <Stat label={t("stats.students")} value={format.number(section.rows.length)} />
          <Stat
            label={t("rate")}
            value={section.rate === null ? "—" : format.number(section.rate, { style: "percent" })}
            className={rateTone(section.rate)}
          />
          <Stat label={t("stats.absences")} value={format.number(section.absences)} className={section.absences ? "text-red-600" : undefined} />
        </dl>

        {!empty ? (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" onClick={onPrint} aria-label={t("print.course", { name: section.title })} title={t("print.course", { name: section.title })}>
              <IconPrinter />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => onReports(section.rows.map((row) => row.student))}
              aria-label={t("print.courseReports", { name: section.title })}
              title={t("print.courseReports", { name: section.title })}
            >
              <IconFileText />
            </Button>
          </div>
        ) : null}
      </div>

      {empty ? (
        <p className="px-4 pb-3 text-sm text-muted-foreground">{t("noStudents")}</p>
      ) : open ? (
        <>
          <div className="flex flex-wrap items-center gap-2 border-b border-primary/10 px-4 py-2.5">
            {(["all", "absent", "low"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => (setFilter(key), setPage(0))}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs whitespace-nowrap transition-colors",
                  filter === key ? "border-primary bg-primary font-medium text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {t(`filter.${key}`)}
              </button>
            ))}
            <span className="flex-1" />
            <NativeSelect value={sort} onChange={(event) => (setSort(event.target.value as Sort), setPage(0))} className="h-8 w-auto text-xs" aria-label={t("sort.label")}>
              {(["name", "lowest", "absences"] as const).map((key) => (
                <option key={key} value={key}>
                  {t(`sort.${key}`)}
                </option>
              ))}
            </NativeSelect>
          </div>

          {!rows.length ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">{t("noMatches")}</p>
          ) : (
            <div className="max-h-[70vh] overflow-auto">
              <table
                className="w-full table-fixed border-separate border-spacing-0 text-sm"
                style={{ minWidth: FIXED_WIDTH + section.sessions.length * SESSION_MIN }}
              >
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className={cn(HEAD, "sticky start-0 z-20 w-56 min-w-56 px-3 py-2.5 text-start")}>{t("student")}</th>
                    <th className={cn(HEAD, "w-26 border-s px-3 py-2.5 text-start")}>{t("print.code")}</th>
                    {section.sessions.map((session) => (
                      <th key={session._id} className={cn(HEAD, "border-s px-1 py-1.5 text-center")} title={session.title}>
                        <span className="block tabular-nums">{date(session.startsAt)}</span>
                        <span className="block text-[11px] font-normal text-muted-foreground">{weekday(session.startsAt)}</span>
                      </th>
                    ))}
                    <th className={cn(HEAD, "w-16 min-w-16 border-s px-2 py-2 text-center")}>{ta("state.present")}</th>
                    <th className={cn(HEAD, "w-16 min-w-16 border-s px-2 py-2 text-center")}>{ta("state.absent")}</th>
                    <th className={cn(HEAD, "w-36 min-w-36 border-s px-2 py-2 text-center")}>{t("rate")}</th>
                    <th className={cn(HEAD, "w-10 border-s px-1 py-2")} aria-label={t("print.report")} />
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ student, cells, summary }) => (
                    <tr key={student.id} className="group even:bg-primary/[0.015] hover:bg-primary/[0.04]">
                      <td className="sticky start-0 z-[5] w-56 min-w-56 border-b bg-card px-3 py-2 group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]">
                        <span className="block max-w-52 truncate font-medium">{student.name}</span>
                      </td>
                      <td className="border-b border-s px-3 py-2 text-start text-xs text-muted-foreground tabular-nums">
                        {student.code ? <span dir="ltr">{student.code}</span> : "—"}
                      </td>
                      {section.sessions.map((session) => {
                        const cell = cells.get(session._id);
                        return (
                          <td
                            key={session._id}
                            className={cn(
                              "border-b border-s px-1 py-2 text-center",
                              !cell && "bg-[repeating-linear-gradient(135deg,var(--muted)_0_4px,transparent_4px_8px)] opacity-60",
                              cell?.state === "absent" && "bg-red-500/[0.06]",
                            )}
                          >
                            {cell ? <AttendanceMark state={cell.state} lateMinutes={cell.lateMinutes} size="sm" /> : null}
                          </td>
                        );
                      })}
                      <td className="border-b border-s px-2 py-2 text-center font-semibold tabular-nums text-emerald-600">{format.number(summary.present + summary.late)}</td>
                      <td className="border-b border-s px-2 py-2 text-center font-semibold tabular-nums text-red-600">{format.number(summary.absent)}</td>
                      <td className="border-b border-s px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                            <span className={cn("block h-full rounded-full", rateBar(summary.rate))} style={{ width: `${(summary.rate ?? 0) * 100}%` }} />
                          </span>
                          <span className={cn("w-10 text-end text-xs font-semibold tabular-nums", rateTone(summary.rate))}>
                            {summary.rate === null ? "—" : format.number(summary.rate, { style: "percent" })}
                          </span>
                        </div>
                      </td>
                      <td className="border-b border-s px-1 py-1 text-center">
                        <Button variant="ghost" size="icon-sm" aria-label={t("print.reportFor", { name: student.name })} title={t("print.reportFor", { name: student.name })} onClick={() => onReport(student)}>
                          <IconFileText />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {t("range", { from: format.number(current * PAGE + 1), to: format.number(Math.min(rows.length, current * PAGE + PAGE)), total: format.number(rows.length) })}
              </span>
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon-sm" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label={t("previous")}>
                  <IconChevronRight className="ltr:rotate-180" />
                </Button>
                <span className="px-2 tabular-nums">{t("pageOf", { page: format.number(current + 1), total: format.number(pages) })}</span>
                <Button variant="outline" size="icon-sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label={t("next")}>
                  <IconChevronLeft className="ltr:rotate-180" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("font-semibold tabular-nums text-foreground", className)}>{value}</dd>
    </div>
  );
}
