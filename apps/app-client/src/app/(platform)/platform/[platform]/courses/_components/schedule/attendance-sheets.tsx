"use client";

import { useEffect, useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { IconArrowsMaximize, IconArrowsMinimize, IconCalendarOff, IconChevronDown, IconFileSpreadsheet, IconFileText, IconListDetails, IconPrinter, IconSearch, IconLayoutGrid, IconX } from "@easy-edu/icons";
import { cn } from "cn";

import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button, buttonVariants } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { downloadBlob, hexOf } from "@/lib/utils/xlsx";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@academyos/frontend-shared/components/ui/dropdown-menu";
import { Input } from "@academyos/frontend-shared/components/ui/input";
import { NativeSelect } from "@academyos/frontend-shared/components/ui/native-select";
import { Skeleton } from "@academyos/frontend-shared/components/ui/skeleton";
import { usePlatform } from "@/components/providers/components/platform.provider";

import { printHtml } from "../../../exams/_hooks/paper-print";
import { useStudentGroups } from "../../../students/_hooks/use-access";
import { type SheetCell, type SheetFilter, type SheetState, type SheetStudent, summarizeCells, useAttendanceSheet } from "../../_hooks/use-attendance";
import { useScheduleTerms } from "../../_hooks/use-schedule-board";
import { AttendanceMark } from "./attendance-mark";
import { AttendanceSection, type SheetSection } from "./attendance-section";
import { AttendanceSummary, type SummaryColumn, type SummaryRow, rateTone } from "./attendance-summary";
import { attendanceWorkbook, excelFileName } from "./attendance-excel";
import { type MatrixSection, type PrintLabels, type StudentReport, matrixDocument, studentReportsDocument, summaryDocument } from "./attendance-print";

type View = "summary" | "detail";
type Period = "month" | "last" | "term" | "custom";
type StudentState = "" | "absent" | "low" | "perfect";
type Sort = "name" | "absences" | "lowest" | "code";

const LOW_RATE = 0.75;
const PALETTE = ["#2f5bea", "#0e9f8e", "#8b5cf6", "#e08a00", "#16a34a", "#e5484d", "#0891b2", "#c2410c", "#db2777", "#4f46e5"];

const cairoDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(date);
const monthRange = (offset: number) => {
  const [y, m] = cairoDay(new Date()).split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + offset, 1));
  const last = new Date(Date.UTC(y, m + offset, 0));
  return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) };
};

export function AttendanceSheets() {
  const t = useTranslations("attendance.sheets");
  const ta = useTranslations("attendance");
  const format = useFormatter();
  const locale = useLocale();
  const { platform } = usePlatform();

  const [view, setView] = useState<View>("summary");
  const [period, setPeriod] = useState<Period>("month");
  const [custom, setCustom] = useState(() => monthRange(0));
  const [group, setGroup] = useState("");
  const [picked, setPicked] = useState<Set<string> | null>(null);
  const [teacher, setTeacher] = useState("");
  const [state, setState] = useState<StudentState>("");
  const [sort, setSort] = useState<Sort>("name");
  const [search, setSearch] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("[data-cell-popover]")) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);
  const [exportError, setExportError] = useState<string | null>(null);

  const groups = useStudentGroups();
  const terms = useScheduleTerms();
  const term = terms.data?.terms.find((row) => row.state === "current" && row.startsOn && row.endsOn) ?? null;

  const range =
    period === "month" ? monthRange(0) : period === "last" ? monthRange(-1) : period === "term" && term ? { from: term.startsOn!, to: term.endsOn! } : custom;
  const filter: SheetFilter = { ...range, course: null, group: group || null, student: null };
  const sheet = useAttendanceSheet(filter);
  const groupName = useMemo(() => new Map((groups.data ?? []).map((row) => [row._id, row.name])), [groups.data]);

  const allColumns = useMemo<SummaryColumn[]>(() => {
    if (!sheet.data) return [];
    const byKey = new Map<string, SummaryColumn>();
    for (const session of sheet.data.sessions) {
      const key = session.course ? `c:${session.course}` : session.group ? `g:${session.group}` : "general";
      if (!byKey.has(key)) byKey.set(key, { key, title: session.courseTitle ?? session.groupName ?? t("general"), color: "", instructors: [], sessions: [] });
      const column = byKey.get(key)!;
      column.sessions.push(session);
      if (session.instructorName && !column.instructors.includes(session.instructorName)) column.instructors.push(session.instructorName);
    }
    return [...byKey.values()].sort((a, b) => a.title.localeCompare(b.title, locale)).map((column, at) => ({ ...column, color: PALETTE[at % PALETTE.length] }));
  }, [sheet.data, t, locale]);
  const teachers = useMemo(() => [...new Set(allColumns.flatMap((column) => column.instructors))].sort((a, b) => a.localeCompare(b, locale)), [allColumns, locale]);

  const columns = useMemo(
    () =>
      allColumns
        .filter((column) => !picked || picked.has(column.key))
        .map((column) => (teacher ? { ...column, sessions: column.sessions.filter((session) => session.instructorName === teacher) } : column))
        .filter((column) => column.sessions.length),
    [allColumns, picked, teacher],
  );

  const rows = useMemo<SummaryRow[]>(() => {
    if (!sheet.data) return [];
    const term = search.trim().toLowerCase();
    const sets = columns.map((column) => new Set(column.sessions.map((session) => session._id)));
    const list: SummaryRow[] = [];
    for (const student of sheet.data.students) {
      if (term && !student.name.toLowerCase().includes(term) && !(student.code ?? "").includes(term)) continue;
      const all: SheetCell[] = [];
      const cells = sets.map((ids) => {
        const mine = student.cells.filter((cell) => ids.has(cell.session));
        if (!mine.length) return null;
        all.push(...mine);
        return { cells: mine, summary: summarizeCells(mine) };
      });
      if (!all.length) continue;
      const total = summarizeCells(all);
      if (state === "absent" && !total.absent) continue;
      if (state === "low" && !(total.rate !== null && total.rate < LOW_RATE)) continue;
      if (state === "perfect" && (total.absent || total.rate === null)) continue;
      list.push({ student, cells, total });
    }
    const by: Record<Sort, (a: SummaryRow, b: SummaryRow) => number> = {
      name: (a, b) => a.student.name.localeCompare(b.student.name, locale),
      absences: (a, b) => b.total.absent - a.total.absent || a.student.name.localeCompare(b.student.name, locale),
      lowest: (a, b) => (a.total.rate ?? 2) - (b.total.rate ?? 2),
      code: (a, b) => (a.student.code ?? "~").localeCompare(b.student.code ?? "~"),
    };
    return list.sort(by[sort]);
  }, [sheet.data, columns, search, state, sort, locale]);

  const sections = useMemo<SheetSection[]>(
    () =>
      columns
        .map((column, at) => {
          const sectionRows = rows
            .filter((row) => row.cells[at])
            .map((row) => ({ student: row.student, cells: new Map(row.cells[at]!.cells.map((cell) => [cell.session, cell])), summary: row.cells[at]!.summary }));
          const rates = sectionRows.map((row) => row.summary.rate).filter((rate): rate is number => rate !== null);
          const rate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
          return {
            key: column.key,
            title: column.title,
            instructors: column.instructors,
            sessions: column.sessions,
            rows: sectionRows,
            rate,
            absences: sectionRows.reduce((sum, row) => sum + row.summary.absent, 0),
            subtitle: [
              t("sessionsCount", { count: column.sessions.length }),
              t("studentsCount", { count: sectionRows.length }),
              rate !== null ? t("average", { rate: format.number(rate, { style: "percent" }) }) : null,
            ]
              .filter(Boolean)
              .join(ta("sep")),
          };
        })
        .filter((section) => section.rows.length),
    [columns, rows, t, ta, format],
  );

  const overall = rows.reduce((acc, row) => ({ p: acc.p + row.total.present + row.total.late, a: acc.a + row.total.absent }), { p: 0, a: 0 });
  const overallRate = overall.p + overall.a ? overall.p / (overall.p + overall.a) : null;
  const sessionsCount = columns.reduce((sum, column) => sum + column.sessions.length, 0);
  const low = rows.filter((row) => row.total.rate !== null && row.total.rate < LOW_RATE).length;

  const day = (value: string) => format.dateTime(new Date(`${value}T12:00:00Z`), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const periodText =
    period === "month" || period === "last"
      ? format.dateTime(new Date(`${range.from}T12:00:00Z`), { month: "long", year: "numeric", timeZone: "UTC" })
      : period === "term" && term
        ? term.name || t("periodLabel", { from: day(range.from), to: day(range.to) })
        : t("periodLabel", { from: day(range.from), to: day(range.to) });
  const pickedTitles = picked ? allColumns.filter((column) => picked.has(column.key)).map((column) => column.title) : [];
  const chips: { key: string; label: string; value: string; clear?: () => void }[] = [
    { key: "period", label: t("context.period"), value: periodText },
    { key: "group", label: t("context.group"), value: group ? (groupName.get(group) ?? "—") : t("context.allGroups"), clear: group ? () => setGroup("") : undefined },
    { key: "teacher", label: t("context.teacher"), value: teacher || t("context.allTeachers"), clear: teacher ? () => setTeacher("") : undefined },
    {
      key: "courses",
      label: t("context.courses"),
      value: picked ? pickedTitles.join(ta("sep")) || "—" : t("context.allCourses"),
      clear: picked ? () => setPicked(null) : undefined,
    },
    ...(state ? [{ key: "state", label: t("context.students"), value: t(`state.${state}`), clear: () => setState("") }] : []),
    ...(search.trim() ? [{ key: "search", label: t("context.search"), value: search.trim(), clear: () => setSearch("") }] : []),
    { key: "sort", label: t("context.sort"), value: t(`sortBy.${sort}`) },
  ];
  const subject = group
    ? (groupName.get(group) ?? "")
    : teacher
      ? teacher
      : picked && pickedTitles.length === 1
        ? pickedTitles[0]
        : null;
  const heading = subject ? t("context.headingOf", { name: subject }) : t("context.heading");
  const printChips = chips.filter((chip) => chip.key !== "sort").map((chip) => `${chip.label}: ${chip.value}`);

  const labels = (): PrintLabels => ({
    locale,
    platformName: platform.name,
    logoUrl: platform.logo?.fileUrl ?? null,
    primary: identityColor(),
    period: periodText,
    printedOn: t("printedOn", { date: format.dateTime(new Date(), { dateStyle: "long" }) }),
    student: t("print.student"),
    code: t("print.code"),
    rate: t("print.rate"),
    present: ta("state.present"),
    late: ta("state.late"),
    absent: ta("state.absent"),
    excused: ta("state.excused"),
    excusedMark: ta("mark.excusedShort"),
    sep: ta("sep"),
    unmarked: ta("state.unmarked"),
    date: t("print.date"),
    time: t("print.time"),
    session: t("print.session"),
    status: t("print.status"),
    guardian: t("print.guardian"),
    groups: t("print.groups"),
    legend: t("print.legend"),
    noData: t("print.noData"),
    reportTitle: t("print.reportTitle"),
    reportNote: t("print.reportNote"),
    pageOf: (page, total) => t("print.pageOf", { page, total }),
    lateBy: (minutes) => ta("lateBy", { minutes }),
    stateText: (value: SheetState) => ta(`state.${value}`),
    total: t("summary.total"),
    average: t("summary.average"),
    notEnrolled: t("print.notEnrolled"),
    lateOf: t("print.lateOf"),
    excusedOf: t("print.excusedOf"),
  });

  const printSummary = () =>
    void printHtml(
      summaryDocument(
        heading,
        columns.map((column) => ({ title: column.title, subtitle: [column.instructors.join(ta("sep")), t("sessionsCount", { count: column.sessions.length })].filter(Boolean).join(ta("sep")), color: column.color })),
        rows.map((row) => ({ name: row.student.name, code: row.student.code, cells: row.cells.map((cell) => cell?.summary ?? null), total: row.total })),
        labels(),
        printChips,
      ),
    );
  const printSheet = (only?: SheetSection) => {
    const printable: MatrixSection[] = (only ? [only] : sections).map((section) => ({
      title: section.title,
      subtitle: [section.instructors.join(ta("sep")), section.subtitle].filter(Boolean).join(ta("sep")),
      sessions: section.sessions,
      rows: section.rows.map((row) => ({ name: row.student.name, code: row.student.code, cells: row.cells, summary: row.summary })),
    }));
    void printHtml(matrixDocument(only ? t("print.sheetTitle", { name: only.title }) : heading, printable, labels(), printChips));
  };
  const reportOf = (student: SheetStudent): StudentReport => {
    const ids = new Set(columns.flatMap((column) => column.sessions.map((session) => session._id)));
    const byId = new Map((sheet.data?.sessions ?? []).map((row) => [row._id, row]));
    const cells = student.cells.filter((cell) => ids.has(cell.session));
    return {
      name: student.name,
      code: student.code,
      guardianName: student.guardianName,
      groups: student.groups.map((id) => groupName.get(id)).filter((name): name is string => Boolean(name)),
      summary: summarizeCells(cells),
      lines: cells.map((cell) => ({ session: byId.get(cell.session)!, cell })).filter((line) => line.session),
    };
  };
  const printReports = (students: SheetStudent[]) => void printHtml(studentReportsDocument(students.map(reportOf), labels()));

  const exportExcel = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const blob = await attendanceWorkbook({
        heading,
        subtitle: [platform.name, periodText, t("printedOn", { date: format.dateTime(new Date(), { dateStyle: "long" }) })].join("   •   "),
        chips: printChips,
        kpis: [
          { label: t("kpi.students"), value: format.number(rows.length) },
          { label: t("kpi.sessions"), value: format.number(sessionsCount) },
          { label: t("kpi.rate"), value: overallRate === null ? "—" : format.number(overallRate, { style: "percent" }) },
          { label: t("kpi.low"), value: format.number(low) },
        ],
        columns,
        rows,
        groupName,
        locale,
        primary: hexOf(identityColor()),
        texts: {
          index: "#",
          student: t("print.student"),
          code: t("print.code"),
          groups: t("print.groups"),
          present: ta("state.present"),
          late: ta("state.late"),
          absent: ta("state.absent"),
          excused: ta("state.excused"),
          unmarked: ta("state.unmarked"),
          rate: t("print.rate"),
          total: t("summary.total"),
          average: t("summary.average"),
          sessions: t("kpi.sessions"),
          course: t("excel.course"),
          instructor: t("context.teacher"),
          group: t("context.group"),
          date: t("print.date"),
          weekday: t("excel.weekday"),
          time: t("print.time"),
          status: t("print.status"),
          lateMinutes: t("excel.lateMinutes"),
          summarySheet: t("view.summary"),
          dataSheet: t("excel.dataSheet"),
          legend: t("excel.legend"),
          detailLegend: t("excel.detailLegend", { excused: ta("mark.excusedShort") }),
          footer: t("excel.footer"),
          sessionsCount: (count) => t("sessionsCount", { count }),
          stateText: (value) => ta(`state.${value}`),
        },
      });
      downloadBlob(excelFileName(heading, periodText), blob);
    } catch {
      setExportError(t("excel.failed"));
    } finally {
      setExporting(false);
    }
  };

  const tabs = (size: "normal" | "compact") => (
    <div role="tablist" aria-label={t("view.label")} className="inline-flex w-fit gap-1 rounded-full border bg-card p-1">
      {(["summary", "detail"] as const).map((key) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={view === key}
          onClick={() => setView(key)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full transition-colors",
            size === "compact" ? "px-3 py-1 text-xs" : "px-4 py-1.5 text-[13px]",
            view === key ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {key === "summary" ? <IconLayoutGrid className="size-4" /> : <IconListDetails className="size-4" />}
          {t(`view.${key}`)}
        </button>
      ))}
    </div>
  );

  const hasData = Boolean(sheet.data?.sessions.length);
  const empty = hasData && (!columns.length || !rows.length);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-80 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => void exportExcel()} disabled={!rows.length || exporting}>
          {exporting ? <Spinner data-icon="inline-start" /> : <IconFileSpreadsheet data-icon="inline-start" className="text-emerald-600" />}
          {t("excel.button")}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger className={buttonVariants({ size: "sm" })} disabled={!rows.length}>
            <IconPrinter data-icon="inline-start" />
            {t("print.menu")}
            <IconChevronDown data-icon="inline-end" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-64">
            <DropdownMenuItem onClick={printSummary}>
              <IconLayoutGrid />
              {t("print.summary")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => printSheet()}>
              <IconListDetails />
              {t("print.detail")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => printReports(rows.map((row) => row.student))}>
              <IconFileText />
              {t("print.reports", { count: rows.length })}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
      </header>

      {exportError ? (
        <Alert variant="destructive">
          <AlertDescription>{exportError}</AlertDescription>
        </Alert>
      ) : null}

      {tabs("normal")}

      <div className="space-y-2.5 rounded-2xl border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">{t("context.period")}</span>
          {(["month", "last", "term", "custom"] as const).map((key) =>
            key === "term" && !term ? null : (
              <Pill key={key} on={period === key} onClick={() => setPeriod(key)}>
                {key === "term" && term?.name ? term.name : t(`period.${key}`)}
              </Pill>
            ),
          )}
          {period === "custom" ? (
            <span className="flex items-center gap-1.5">
              <Input type="date" value={custom.from} onChange={(event) => event.target.value && setCustom({ ...custom, from: event.target.value })} className="h-8 w-auto" aria-label={t("from")} />
              <span className="text-muted-foreground">–</span>
              <Input type="date" value={custom.to} min={custom.from} onChange={(event) => event.target.value && setCustom({ ...custom, to: event.target.value })} className="h-8 w-auto" aria-label={t("to")} />
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-8 rounded-full text-[13px]", picked && "border-primary text-primary")} disabled={!allColumns.length}>
              {picked ? t("filters.coursesCount", { count: picked.size, total: allColumns.length }) : t("context.allCourses")}
              <IconChevronDown data-icon="inline-end" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-80 min-w-72 overflow-y-auto">
              {allColumns.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.key}
                  checked={!picked || picked.has(column.key)}
                  closeOnClick={false}
                  onCheckedChange={(checked) => {
                    const next = new Set(picked ?? allColumns.map((row) => row.key));
                    if (checked) next.add(column.key);
                    else next.delete(column.key);
                    setPicked(next.size === allColumns.length ? null : next);
                  }}
                >
                  <i aria-hidden="true" className="h-5 w-1 shrink-0 rounded-full" style={{ background: column.color }} />
                  <span className="min-w-0">
                    <span className="block truncate">{column.title}</span>
                    {column.instructors.length ? <span className="block truncate text-xs text-muted-foreground">{column.instructors.join(ta("sep"))}</span> : null}
                  </span>
                </DropdownMenuCheckboxItem>
              ))}
              <DropdownMenuSeparator />
              <div className="flex justify-between px-2 py-1 text-xs">
                <button type="button" className="text-primary hover:underline" onClick={() => setPicked(null)}>
                  {t("filters.all")}
                </button>
                <button type="button" className="text-primary hover:underline" onClick={() => setPicked(new Set())}>
                  {t("filters.none")}
                </button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
          <NativeSelect value={group} onChange={(event) => setGroup(event.target.value)} className="h-8 w-auto min-w-40 rounded-full text-[13px]" aria-label={t("context.group")}>
            <option value="">{t("context.allGroups")}</option>
            {(groups.data ?? []).map((row) => (
              <option key={row._id} value={row._id}>
                {row.name}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={teacher} onChange={(event) => setTeacher(event.target.value)} className="h-8 w-auto min-w-36 rounded-full text-[13px]" aria-label={t("context.teacher")}>
            <option value="">{t("context.allTeachers")}</option>
            {teachers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
          <span className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <NativeSelect value={state} onChange={(event) => setState(event.target.value as StudentState)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("context.students")}>
            <option value="">{t("filter.all")}</option>
            {(["absent", "low", "perfect"] as const).map((key) => (
              <option key={key} value={key}>
                {t(`state.${key}`)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="h-8 w-auto rounded-full text-[13px]" aria-label={t("sort.label")}>
            {(["name", "absences", "lowest", "code"] as const).map((key) => (
              <option key={key} value={key}>
                {t("sortBy.option", { name: t(`sortBy.${key}`) })}
              </option>
            ))}
          </NativeSelect>
          <span className="flex-1" />
          <label className="relative">
            <IconSearch className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} className="h-8 w-60 rounded-full ps-8" />
          </label>
        </div>
      </div>

      {sheet.data?.truncated ? (
        <Alert>
          <AlertDescription>{t("truncated")}</AlertDescription>
        </Alert>
      ) : null}

      {sheet.isPending ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : sheet.error ? (
        <p className="text-sm text-destructive">{sheet.error.message}</p>
      ) : !hasData ? (
        <Empty title={t("emptyTitle")} hint={t("emptyHint")} />
      ) : (
        <>
          <dl className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Kpi label={t("kpi.students")} value={format.number(rows.length)} />
            <Kpi label={t("kpi.sessions")} value={format.number(sessionsCount)} />
            <Kpi label={t("kpi.rate")} value={overallRate === null ? "—" : format.number(overallRate, { style: "percent" })} tone={rateTone(overallRate)} />
            <Kpi label={t("kpi.low")} value={format.number(low)} tone={low ? "text-red-600 dark:text-red-400" : undefined} />
          </dl>

          <div
            className={cn(full ? "fixed inset-0 z-50 flex flex-col gap-3 bg-background p-3 sm:p-4" : "space-y-4")}
            {...(full ? { role: "dialog", "aria-modal": true, "aria-label": heading } : {})}
          >
          <section className="shrink-0 space-y-2.5 rounded-2xl border border-primary/15 bg-[color-mix(in_oklab,var(--primary)_3%,var(--card))] px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <h2 className="text-lg font-semibold">
                {heading}
                <span className="font-normal text-muted-foreground"> — {t(`view.${view}`)}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {[t("studentsCount", { count: rows.length }), t("coursesCount", { count: columns.length }), periodText].join(ta("sep"))}
                </span>
                {full ? tabs("compact") : null}
                {full ? (
                  <Button size="sm" className="rounded-full" onClick={() => setFull(false)}>
                    <IconArrowsMinimize data-icon="inline-start" />
                    {t("focus.exit")}
                  </Button>
                ) : (
                  <Button variant="outline" size="sm" className="rounded-full" onClick={() => setFull(true)} disabled={empty}>
                    <IconArrowsMaximize data-icon="inline-start" />
                    {t("focus.enter")}
                  </Button>
                )}
              </div>
            </div>
            <ul className="flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <li key={chip.key} className={cn("inline-flex items-center gap-1 rounded-full bg-primary/[0.08] py-1 text-[12.5px]", chip.clear ? "ps-3 pe-1" : "px-3")}>
                  <span className="text-muted-foreground">{chip.label}:</span>
                  <b className="max-w-72 truncate font-semibold">{chip.value}</b>
                  {chip.clear ? (
                    <button
                      type="button"
                      onClick={chip.clear}
                      aria-label={t("context.clear", { name: chip.label })}
                      className="grid size-5 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <IconX className="size-3.5" />
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>

          {empty ? (
            <Empty title={t("noMatchesTitle")} hint={t("noMatchesHint")} />
          ) : view === "summary" ? (
            <AttendanceSummary columns={columns} rows={rows} onReport={(student) => printReports([student])} fill={full} />
          ) : (
            <div className={cn("space-y-2.5", full && "min-h-0 flex-1 overflow-y-auto")}>
              {sections.map((section) => {
                const single = sections.length === 1 || Boolean(search.trim());
                return (
                  <AttendanceSection
                    key={`${section.key}:${search}:${state}:${sort}`}
                    section={section}
                    open={single || openKey === section.key}
                    collapsible={!single}
                    onToggle={() => setOpenKey(openKey === section.key ? null : section.key)}
                    onPrint={() => printSheet(section)}
                    onReports={printReports}
                    onReport={(student) => printReports([student])}
                  />
                );
              })}
            </div>
          )}

          {!empty ? (
            view === "summary" ? (
              <p className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>
                  <b className="text-emerald-600">8</b> {t("legend.present")}
                </span>
                <span>
                  <b className="text-amber-600">²</b> {t("legend.late")}
                </span>
                <span>
                  <b className="text-red-600">2</b> {t("legend.absent")}
                </span>
                <span>
                  <b className="text-sky-600">₁</b> {t("legend.excused")}
                </span>
                <span>{t("legend.notEnrolled")}</span>
                <span>{t("legend.click")}</span>
              </p>
            ) : (
              <p className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                {(["present", "late", "absent", "excused", "unmarked"] as const).map((value) => (
                  <span key={value} className="inline-flex items-center gap-1">
                    <AttendanceMark state={value} size="sm" />
                    {ta(`state.${value}`)}
                  </span>
                ))}
                <span>{t("legendBlank")}</span>
              </p>
            )
          ) : null}
          </div>
        </>
      )}
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1 text-[12.5px] whitespace-nowrap transition-colors",
        on ? "border-primary bg-primary font-medium text-primary-foreground" : "bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Kpi({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl border bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("mt-1 text-2xl font-semibold tabular-nums", tone)}>{value}</dd>
    </div>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-14 text-center">
      <IconCalendarOff className="size-9 text-icon" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{title}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function identityColor(): string {
  if (typeof window === "undefined") return "#2346d8";
  const style = getComputedStyle(document.documentElement);
  return (style.getPropertyValue("--color-primary") || style.getPropertyValue("--primary")).trim() || "#2346d8";
}
