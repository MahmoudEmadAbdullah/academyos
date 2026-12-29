"use client";

import { useEffect, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { IconChevronLeft, IconChevronRight, IconFileText, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Button } from "@academyos/frontend-shared/components/ui/button";

import type { SheetCell, SheetSession, SheetStudent, summarizeCells } from "../../_hooks/use-attendance";
import { AttendanceMark } from "./attendance-mark";

type Summary = ReturnType<typeof summarizeCells>;

export type SummaryColumn = {
  key: string;
  title: string;
  color: string;
  instructors: string[];
  sessions: SheetSession[];
};

export type SummaryRow = {
  student: SheetStudent;
  cells: ({ cells: SheetCell[]; summary: Summary } | null)[];
  total: Summary;
};

const PAGE = 50;

export const rateTone = (rate: number | null) =>
  rate === null ? "text-muted-foreground" : rate >= 0.85 ? "text-emerald-600 dark:text-emerald-400" : rate >= 0.65 ? "text-amber-600" : "text-red-600 dark:text-red-400";
const rateBar = (rate: number | null) => (rate === null ? "" : rate >= 0.85 ? "bg-emerald-500" : rate >= 0.65 ? "bg-amber-400" : "bg-red-500");

const HEAD = "bg-[color-mix(in_oklab,var(--primary)_7%,var(--card))] text-foreground";
const STRIPES = "bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--muted-foreground)_14%,transparent)_0_4px,transparent_4px_8px)]";
const NAME_COL = "sticky start-0 w-48 min-w-48 max-w-48";
const CODE_COL = "sticky start-48 w-[84px] min-w-[84px] border-e-2 border-e-primary/15";
const GROUP_EDGE = "border-s-2 border-s-primary/15";

export function AttendanceSummary({
  columns,
  rows,
  onReport,
  fill = false,
}: {
  columns: SummaryColumn[];
  rows: SummaryRow[];
  onReport: (student: SheetStudent) => void;
  fill?: boolean;
}) {
  const t = useTranslations("attendance.sheets");
  const ta = useTranslations("attendance");
  const format = useFormatter();
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<{ row: number; column: number; rect: DOMRect } | null>(null);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const visible = rows.slice(current * PAGE, current * PAGE + PAGE);
  const n = (value: number) => format.number(value);
  const pct = (rate: number | null) => (rate === null ? "—" : format.number(rate, { style: "percent" }));

  const averages = columns.map((_, at) => {
    let present = 0;
    let absent = 0;
    let students = 0;
    for (const row of rows) {
      const cell = row.cells[at];
      if (!cell) continue;
      students += 1;
      present += cell.summary.present + cell.summary.late;
      absent += cell.summary.absent;
    }
    return { rate: present + absent ? present / (present + absent) : null, students };
  });
  const overall = rows.reduce((acc, row) => ({ p: acc.p + row.total.present + row.total.late, a: acc.a + row.total.absent }), { p: 0, a: 0 });

  return (
    <section className={cn("overflow-hidden rounded-2xl border border-primary/15 bg-card", fill && "flex min-h-0 flex-1 flex-col")}>
      <div className={cn("overflow-auto", fill ? "min-h-0 flex-1" : "max-h-[72vh]")}>
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-20">
            <tr>
              <th rowSpan={2} className={cn(HEAD, NAME_COL, "z-30 border-b border-primary/10 px-3 py-2 text-start text-xs font-semibold")}>
                {t("student")}
              </th>
              <th rowSpan={2} className={cn(HEAD, CODE_COL, "z-30 border-b border-primary/10 px-2 py-2 text-center text-xs font-semibold")}>
                {t("print.code")}
              </th>
              {columns.map((column) => (
                <th key={column.key} colSpan={2} title={column.title} className={cn(HEAD, GROUP_EDGE, "min-w-36 max-w-52 border-b border-primary/10 px-2.5 pt-2 pb-1.5 text-center align-top")}>
                  <span className="flex items-start justify-center gap-1.5 text-[12px] leading-snug font-semibold">
                    <i aria-hidden="true" className="mt-[5px] size-2 shrink-0 rounded-full" style={{ background: column.color }} />
                    <span className="line-clamp-2 text-balance">{column.title}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[10.5px] font-normal text-muted-foreground">
                    {[column.instructors.join(ta("sep")), t("sessionsCount", { count: column.sessions.length })].filter(Boolean).join(ta("sep"))}
                  </span>
                </th>
              ))}
              <th colSpan={3} className={cn("border-s-2 border-s-foreground/25 border-b border-primary/10 bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] px-3 py-2 text-center text-[13px] font-semibold")}>
                {t("summary.total")}
                <span className="block text-[11px] font-normal text-muted-foreground">{t("summary.totalHint")}</span>
              </th>
            </tr>
            <tr className="text-[11.5px] text-muted-foreground">
              {columns.map((column) => (
                <SubHeads key={column.key} />
              ))}
              <th className="min-w-16 border-s-2 border-s-foreground/25 border-b border-primary/10 bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] py-1.5 font-medium">{t("summary.present")}</th>
              <th className="min-w-16 border-b border-primary/10 bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] py-1.5 font-medium">{t("summary.absent")}</th>
              <th className="min-w-36 border-b border-primary/10 bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] py-1.5 font-medium">{t("rate")}</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => {
              const rowAt = current * PAGE + index;
              return (
                <tr key={row.student.id} className="group">
                  <td className={cn(NAME_COL, "z-10 border-b bg-card py-2 ps-3 pe-1 group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]")}>
                    <div className="flex items-center gap-1">
                      <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium" title={row.student.name}>
                        {row.student.name}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={t("print.reportFor", { name: row.student.name })}
                        title={t("print.reportFor", { name: row.student.name })}
                        onClick={() => onReport(row.student)}
                      >
                        <IconFileText />
                      </Button>
                    </div>
                  </td>
                  <td className={cn(CODE_COL, "z-10 border-b bg-card px-2 py-2 text-center text-xs text-muted-foreground tabular-nums group-hover:bg-[color-mix(in_oklab,var(--primary)_4%,var(--card))]")}>
                    <span dir="ltr">{row.student.code ?? "—"}</span>
                  </td>
                  {row.cells.map((cell, columnAt) => {
                    if (!cell) {
                      return (
                        <td key={columns[columnAt].key} colSpan={2} className={cn(GROUP_EDGE, STRIPES, "border-b text-center text-muted-foreground/60")} title={t("summary.notEnrolledIn", { name: columns[columnAt].title })}>
                          —
                        </td>
                      );
                    }
                    const s = cell.summary;
                    const present = s.present + s.late;
                    const share = present + s.absent ? s.absent / (present + s.absent) : 0;
                    const active = open?.row === rowAt && open.column === columnAt;
                    const openCell = (event: React.MouseEvent<HTMLTableCellElement>) =>
                      setOpen(active ? null : { row: rowAt, column: columnAt, rect: event.currentTarget.getBoundingClientRect() });
                    return (
                      <CellPair
                        key={columns[columnAt].key}
                        present={present}
                        late={s.late}
                        absent={s.absent}
                        excused={s.excused}
                        share={share}
                        active={active}
                        format={n}
                        onOpen={openCell}
                        label={t("summary.cellLabel", { name: row.student.name, course: columns[columnAt].title })}
                      />
                    );
                  })}
                  <td className="border-s-2 border-s-foreground/25 border-b bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] text-center font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">{n(row.total.present + row.total.late)}</td>
                  <td className={cn("border-b bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] text-center font-semibold tabular-nums", row.total.absent ? "text-red-600 dark:text-red-400" : "text-muted-foreground/60")}>{n(row.total.absent)}</td>
                  <td className="border-b bg-[color-mix(in_oklab,var(--primary)_5%,var(--card))] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                        <span className={cn("block h-full rounded-full", rateBar(row.total.rate))} style={{ width: `${(row.total.rate ?? 0) * 100}%` }} />
                      </span>
                      <span className={cn("w-10 text-end text-xs font-semibold tabular-nums", rateTone(row.total.rate))}>{pct(row.total.rate)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="sticky bottom-0 z-20">
            <tr>
              <td colSpan={2} className={cn(HEAD, "sticky start-0 z-30 border-t-2 border-e-2 border-primary/15 border-e-primary/15 px-3 py-2 text-xs font-semibold")}>
                {t("summary.average")}
                <span className="block font-normal text-muted-foreground">{t("summary.averageHint")}</span>
              </td>
              {averages.map((average, at) => (
                <td key={columns[at].key} colSpan={2} className={cn(HEAD, GROUP_EDGE, "border-t-2 border-t-primary/15 py-2 text-center")}>
                  <b className={cn("block text-sm tabular-nums", rateTone(average.rate))}>{pct(average.rate)}</b>
                  <span className="text-[11px] text-muted-foreground">{t("studentsCount", { count: average.students })}</span>
                </td>
              ))}
              <td colSpan={3} className="border-s-2 border-s-foreground/25 border-t-2 border-t-primary/15 bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))] py-2 text-center">
                <b className={cn("text-sm tabular-nums", rateTone(overall.p + overall.a ? overall.p / (overall.p + overall.a) : null))}>
                  {pct(overall.p + overall.a ? overall.p / (overall.p + overall.a) : null)}
                </b>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {pages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/10 px-4 py-2.5 text-xs text-muted-foreground">
          <span className="tabular-nums">
            {t("range", { from: n(current * PAGE + 1), to: n(Math.min(rows.length, current * PAGE + PAGE)), total: n(rows.length) })}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label={t("previous")}>
              <IconChevronRight className="ltr:rotate-180" />
            </Button>
            <span className="px-2 tabular-nums">{t("pageOf", { page: n(current + 1), total: n(pages) })}</span>
            <Button variant="outline" size="icon-sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} aria-label={t("next")}>
              <IconChevronLeft className="ltr:rotate-180" />
            </Button>
          </div>
        </div>
      ) : null}

      {open && rows[open.row]?.cells[open.column] ? (
        <CellPopover
          rect={open.rect}
          student={rows[open.row].student}
          column={columns[open.column]}
          cells={rows[open.row].cells[open.column]!.cells}
          summary={rows[open.row].cells[open.column]!.summary}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </section>
  );
}

function SubHeads() {
  const t = useTranslations("attendance.sheets.summary");
  return (
    <>
      <th className={cn(HEAD, GROUP_EDGE, "min-w-16 border-b border-primary/10 py-1.5 font-medium")}>{t("present")}</th>
      <th className={cn(HEAD, "min-w-16 border-b border-primary/10 py-1.5 font-medium")}>{t("absent")}</th>
    </>
  );
}

function CellPair({
  present,
  late,
  absent,
  excused,
  share,
  active,
  format,
  onOpen,
  label,
}: {
  present: number;
  late: number;
  absent: number;
  excused: number;
  share: number;
  active: boolean;
  format: (value: number) => string;
  onOpen: (event: React.MouseEvent<HTMLTableCellElement>) => void;
  label: string;
}) {
  const base = "cursor-pointer border-b py-2.5 text-center text-[15px] font-semibold tabular-nums transition-colors hover:bg-primary/[0.06]";
  const ring = active ? "outline-2 -outline-offset-2 outline-primary" : "";
  return (
    <>
      <td className={cn(base, GROUP_EDGE, ring, present ? "text-emerald-600 dark:text-emerald-400" : "font-normal text-muted-foreground/60")} onClick={onOpen} aria-label={label}>
        {format(present)}
        {late ? <sup className="ms-0.5 text-[10px] font-semibold text-amber-600">{format(late)}</sup> : null}
      </td>
      <td
        className={cn(base, ring, absent ? "text-red-600 dark:text-red-400" : "font-normal text-muted-foreground/60")}
        style={absent ? { background: `rgb(239 68 68 / ${(0.07 + share * 0.2).toFixed(3)})` } : undefined}
        onClick={onOpen}
        aria-label={label}
      >
        {format(absent)}
        {excused ? <sub className="ms-0.5 text-[10px] font-semibold text-sky-600">{format(excused)}</sub> : null}
      </td>
    </>
  );
}

function CellPopover({
  rect,
  student,
  column,
  cells,
  summary,
  onClose,
}: {
  rect: DOMRect;
  student: SheetStudent;
  column: SummaryColumn;
  cells: SheetCell[];
  summary: Summary;
  onClose: () => void;
}) {
  const t = useTranslations("attendance.sheets");
  const ta = useTranslations("attendance");
  const format = useFormatter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const away = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    };
    const timer = window.setTimeout(() => document.addEventListener("mousedown", away), 0);
    document.addEventListener("keydown", key);
    window.addEventListener("scroll", onClose, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", key);
      window.removeEventListener("scroll", onClose, true);
    };
  }, [onClose]);

  const byId = new Map(column.sessions.map((session) => [session._id, session]));
  const lines = cells
    .map((cell) => ({ cell, session: byId.get(cell.session) }))
    .filter((line): line is { cell: SheetCell; session: SheetSession } => Boolean(line.session))
    .sort((a, b) => a.session.startsAt.localeCompare(b.session.startsAt));
  const width = 320;
  const top = Math.min(window.innerHeight - 360, rect.bottom + 8);
  const left = Math.max(12, Math.min(window.innerWidth - width - 12, rect.left + rect.width / 2 - width / 2));

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={`${student.name} — ${column.title}`}
      data-cell-popover
      className="fixed z-[70] rounded-2xl border bg-popover p-3.5 text-popover-foreground shadow-[0_24px_48px_-24px_rgb(15_23_42/0.45)]"
      style={{ top, left, width }}
    >
      <div className="mb-2.5 flex items-start gap-2">
        <i aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: column.color }} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{student.name}</p>
          <p className="truncate text-xs text-muted-foreground">{column.title}</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t("summary.close")}>
          <IconX />
        </Button>
      </div>
      <dl className="mb-2.5 grid grid-cols-3 gap-1.5 text-center text-[11px]">
        <Tile label={ta("state.present")} value={format.number(summary.present)} tone="text-emerald-600 dark:text-emerald-400" />
        <Tile label={ta("state.late")} value={format.number(summary.late)} tone="text-amber-600" />
        <Tile label={ta("state.absent")} value={format.number(summary.absent)} tone="text-red-600 dark:text-red-400" />
      </dl>
      <ul className="max-h-60 space-y-1 overflow-y-auto">
        {lines.map(({ cell, session }) => (
          <li key={session._id} className="flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-2.5 py-1.5 text-xs">
            <span className="tabular-nums">{format.dateTime(new Date(session.startsAt), { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span>
            <AttendanceMark state={cell.state} lateMinutes={cell.lateMinutes} size="sm" withLabel />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Tile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg bg-muted/50 py-1.5">
      <dd className={cn("text-base font-semibold tabular-nums", tone)}>{value}</dd>
      <dt className="text-muted-foreground">{label}</dt>
    </div>
  );
}
