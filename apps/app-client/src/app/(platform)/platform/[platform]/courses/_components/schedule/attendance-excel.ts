import { type XCell, type XRow, type XSheet, type XStyle, buildXlsx, sheetName, tint } from "@/lib/utils/xlsx";

import type { SheetCell, SheetState, SheetStudent } from "../../_hooks/use-attendance";
import type { SummaryColumn, SummaryRow } from "./attendance-summary";

export type ExcelTexts = {
  index: string;
  student: string;
  code: string;
  groups: string;
  present: string;
  late: string;
  absent: string;
  excused: string;
  unmarked: string;
  rate: string;
  total: string;
  average: string;
  sessions: string;
  course: string;
  instructor: string;
  group: string;
  date: string;
  weekday: string;
  time: string;
  status: string;
  lateMinutes: string;
  summarySheet: string;
  dataSheet: string;
  legend: string;
  detailLegend: string;
  footer: string;
  sessionsCount: (count: number) => string;
  stateText: (state: SheetState) => string;
};

export type ExcelInput = {
  heading: string;
  subtitle: string;
  chips: string[];
  kpis: { label: string; value: string }[];
  columns: SummaryColumn[];
  rows: SummaryRow[];
  groupName: Map<string, string>;
  locale: string;
  primary: string;
  texts: ExcelTexts;
};

const INK = "141A2E";
const MUTED = "667089";
const OK = "059669";
const LATE = "D97706";
const NO = "DC2626";
const EX = "0284C7";
const ZEBRA = "F7F9FC";

const rateColor = (rate: number | null) => (rate === null ? MUTED : rate >= 0.85 ? OK : rate >= 0.65 ? LATE : NO);

type Summary = SummaryRow["total"];
const rateOf = (s: { present: number; late: number; absent: number }) => (s.present + s.late + s.absent ? (s.present + s.late) / (s.present + s.late + s.absent) : null);

function banner(input: ExcelInput, width: number, title: string, extra: string[] = []): { rows: XRow[]; merges: XSheet["merges"] } {
  const line = (r: number): [number, number, number, number] => [r, 0, r, width - 1];
  const rows: XRow[] = [
    { cells: [{ v: title, s: { bold: true, size: 16, color: "FFFFFF", fill: input.primary, border: "none", indent: 1 } }, ...blank(width - 1, { fill: input.primary, border: "none" })], height: 34 },
    { cells: [{ v: input.subtitle, s: { color: "FFFFFF", fill: tint(input.primary, 0.2), border: "none", indent: 1, size: 10 } }, ...blank(width - 1, { fill: tint(input.primary, 0.2), border: "none" })], height: 20 },
    { cells: [{ v: [...input.chips, ...extra].join("    |    "), s: { color: INK, fill: tint(input.primary, 0.9), border: "none", indent: 1, size: 10, wrap: true } }, ...blank(width - 1, { fill: tint(input.primary, 0.9), border: "none" })], height: 30 },
  ];
  return { rows, merges: [line(0), line(1), line(2)] };
}

const blank = (count: number, s?: XStyle) => Array.from({ length: Math.max(0, count) }, () => ({ v: null, s }));

function summarySheet(input: ExcelInput, taken: Set<string>): XSheet {
  const { columns, rows, texts: t, primary } = input;
  const FIXED = 4;
  const TOTAL = 5;
  const width = FIXED + columns.length * 2 + TOTAL;
  const head = banner(input, width, input.heading);
  const merges = [...head.merges!];

  const kpis: XRow = {
    cells: [{ v: input.kpis.map((kpi) => `${kpi.label}: ${kpi.value}`).join("      "), s: { bold: true, color: INK, border: "none", indent: 1, size: 11 } }, ...blank(width - 1, { border: "none" })],
    height: 24,
  };
  merges.push([3, 0, 3, width - 1]);
  const gap: XRow = { cells: [], height: 6 };

  const H1 = 5;
  const headStyle: XStyle = { bold: true, color: "FFFFFF", fill: primary, h: "center", wrap: true, size: 10 };
  const subStyle: XStyle = { bold: true, color: INK, fill: tint(primary, 0.82), h: "center", size: 10 };
  const totalHead: XStyle = { ...headStyle, fill: "1F2A44", edge: INK };
  const row1: XRow = {
    cells: [
      { v: t.index, s: headStyle },
      { v: t.student, s: headStyle },
      { v: t.code, s: headStyle },
      { v: t.groups, s: headStyle },
      ...columns.flatMap((column) => {
        const color = column.color.replace("#", "").toUpperCase();
        const title = [column.title, [column.instructors.join("، "), t.sessionsCount(column.sessions.length)].filter(Boolean).join(" — ")].join("\n");
        return [{ v: title, s: { ...headStyle, fill: color, edge: INK } }, { v: null, s: { ...headStyle, fill: color } }];
      }),
      { v: t.total, s: totalHead },
      ...blank(TOTAL - 1, { ...headStyle, fill: "1F2A44" }),
    ],
    height: 40,
  };
  const row2: XRow = {
    cells: [
      ...blank(FIXED, subStyle),
      ...columns.flatMap((column) => {
        const soft = tint(column.color.replace("#", "").toUpperCase(), 0.84);
        return [
          { v: t.present, s: { ...subStyle, fill: soft, edge: INK } },
          { v: t.absent, s: { ...subStyle, fill: soft } },
        ];
      }),
      { v: t.present, s: { ...subStyle, fill: "DDE3EE", edge: INK } },
      { v: t.late, s: { ...subStyle, fill: "DDE3EE" } },
      { v: t.absent, s: { ...subStyle, fill: "DDE3EE" } },
      { v: t.excused, s: { ...subStyle, fill: "DDE3EE" } },
      { v: t.rate, s: { ...subStyle, fill: "DDE3EE" } },
    ],
    height: 22,
  };
  for (let c = 0; c < FIXED; c += 1) merges.push([H1, c, H1 + 1, c]);
  columns.forEach((_, at) => merges.push([H1, FIXED + at * 2, H1, FIXED + at * 2 + 1]));
  merges.push([H1, FIXED + columns.length * 2, H1, width - 1]);

  const body: XRow[] = rows.map((row, at) => {
    const zebra = at % 2 ? ZEBRA : undefined;
    const base: XStyle = { fill: zebra, size: 11 };
    const number = (value: number, color: string, extra: XStyle = {}): { v: number; s: XStyle } => ({
      v: value,
      s: { ...base, h: "center", bold: value > 0, color: value > 0 ? color : "B8BFD0", ...extra },
    });
    const total = row.total;
    return {
      height: 21,
      cells: [
        { v: at + 1, s: { ...base, h: "center", color: MUTED, size: 10 } },
        { v: row.student.name, s: { ...base, bold: true, color: INK, indent: 1 } },
        { v: row.student.code ?? "—", s: { ...base, h: "center", color: MUTED, size: 10 } },
        { v: row.student.groups.map((id) => input.groupName.get(id)).filter(Boolean).join("، ") || "—", s: { ...base, color: MUTED, size: 10, indent: 1 } },
        ...row.cells.flatMap((cell): XCell[] => {
          if (!cell) return [{ v: "—", s: { ...base, hatch: true, h: "center", color: "B8BFD0", edge: "C9CFDB" } }, { v: null, s: { ...base, hatch: true } }];
          const s = cell.summary;
          const share = s.present + s.late + s.absent ? s.absent / (s.present + s.late + s.absent) : 0;
          return [
            number(s.present + s.late, OK, { edge: "C9CFDB" }),
            number(s.absent, NO, s.absent ? { fill: share >= 0.34 ? "FAD4D4" : share >= 0.15 ? "FCE4E4" : "FEF1F1" } : {}),
          ];
        }),
        number(total.present + total.late, OK, { edge: INK, fill: "EEF2F8" }),
        number(total.late, LATE, { fill: "EEF2F8" }),
        number(total.absent, NO, { fill: "EEF2F8" }),
        number(total.excused, EX, { fill: "EEF2F8" }),
        { v: total.rate ?? "—", s: { ...base, fill: "EEF2F8", h: "center", bold: true, numFmt: "0%", color: rateColor(total.rate) } },
      ],
    };
  });

  const sum = (list: Summary[]) => list.reduce((acc, s) => ({ present: acc.present + s.present, late: acc.late + s.late, absent: acc.absent + s.absent }), { present: 0, late: 0, absent: 0 });
  const footStyle: XStyle = { bold: true, fill: tint(primary, 0.88), h: "center", bottom: primary };
  const footAt = H1 + 2 + body.length;
  const all = rateOf(sum(rows.map((row) => row.total)));
  const foot: XRow = {
    height: 24,
    cells: [
      { v: t.average, s: { ...footStyle, h: "general", indent: 1, color: INK } },
      ...blank(FIXED - 1, footStyle),
      ...columns.flatMap((_, at) => {
        const rate = rateOf(sum(rows.map((row) => row.cells[at]?.summary).filter((s): s is Summary => Boolean(s))));
        return [{ v: rate ?? "—", s: { ...footStyle, numFmt: "0%", color: rateColor(rate), edge: INK } }, { v: null, s: footStyle }];
      }),
      { v: all ?? "—", s: { ...footStyle, numFmt: "0%", color: rateColor(all), edge: INK, size: 12 } },
      ...blank(TOTAL - 1, footStyle),
    ],
  };
  merges.push([footAt, 0, footAt, FIXED - 1]);
  columns.forEach((_, at) => merges.push([footAt, FIXED + at * 2, footAt, FIXED + at * 2 + 1]));
  merges.push([footAt, FIXED + columns.length * 2, footAt, width - 1]);
  const legend: XRow = { cells: [{ v: t.legend, s: { color: MUTED, size: 9, border: "none", wrap: true, indent: 1 } }, ...blank(width - 1, { border: "none" })], height: 30 };
  merges.push([footAt + 2, 0, footAt + 2, width - 1]);

  return {
    name: sheetName(t.summarySheet, taken),
    rtl: input.locale !== "en",
    rows: [...head.rows, kpis, gap, row1, row2, ...body, foot, { cells: [], height: 6 }, legend],
    cols: [5, 28, 12, 24, ...columns.flatMap(() => [10, 10]), 10, 10, 10, 10, 11],
    merges,
    freeze: { rows: H1 + 2, cols: 2 },
    filter: body.length ? { row: H1 + 1, from: 0, to: width - 1, last: H1 + 1 + body.length } : undefined,
    landscape: true,
    printTitles: [H1, H1 + 1],
    footer: t.footer,
  };
}

const MARK: Record<string, string> = { present: "✓", late: "✓", absent: "✗", unmarked: "–", pending: "–", not_started: "–" };

function detailSheet(input: ExcelInput, columnAt: number, taken: Set<string>): XSheet | null {
  const { texts: t } = input;
  const column = input.columns[columnAt];
  const students = input.rows.filter((row) => row.cells[columnAt]);
  if (!students.length) return null;
  const sessions = [...column.sessions].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const tag = input.locale === "en" ? "en-GB" : "ar-EG-u-nu-latn";
  const day = new Intl.DateTimeFormat(tag, { day: "numeric", month: "numeric" });
  const weekday = new Intl.DateTimeFormat(tag, { weekday: "short" });
  const FIXED = 3;
  const TOTAL = 5;
  const width = FIXED + sessions.length + TOTAL;
  const color = column.color.replace("#", "").toUpperCase();
  const head = banner({ ...input, primary: color }, width, `${column.title}`, [column.instructors.join("، "), t.sessionsCount(sessions.length)].filter(Boolean));
  const merges = [...head.merges!];

  const headStyle: XStyle = { bold: true, color: "FFFFFF", fill: color, h: "center", wrap: true, size: 10 };
  const H = 4;
  const header: XRow = {
    height: 34,
    cells: [
      { v: t.index, s: headStyle },
      { v: t.student, s: headStyle },
      { v: t.code, s: headStyle },
      ...sessions.map((session) => ({ v: `${weekday.format(new Date(session.startsAt))}\n${day.format(new Date(session.startsAt))}`, s: { ...headStyle, size: 9 } })),
      { v: t.present, s: { ...headStyle, fill: "1F2A44", edge: INK } },
      { v: t.late, s: { ...headStyle, fill: "1F2A44" } },
      { v: t.absent, s: { ...headStyle, fill: "1F2A44" } },
      { v: t.excused, s: { ...headStyle, fill: "1F2A44" } },
      { v: t.rate, s: { ...headStyle, fill: "1F2A44" } },
    ],
  };

  const body: XRow[] = students.map((row, at) => {
    const zebra = at % 2 ? ZEBRA : undefined;
    const cells = new Map(row.cells[columnAt]!.cells.map((cell) => [cell.session, cell]));
    const s = row.cells[columnAt]!.summary;
    const mark = (cell: SheetCell | undefined) => {
      if (!cell) return { v: null, s: { fill: zebra, hatch: true } as XStyle };
      const base: XStyle = { fill: zebra, h: "center", bold: true, size: 12 };
      switch (cell.state) {
        case "present":
          return { v: "✓", s: { ...base, color: OK } };
        case "late":
          return { v: cell.lateMinutes ? `✓ ${cell.lateMinutes}′` : "✓", s: { ...base, color: LATE, size: 10 } };
        case "absent":
          return { v: "✗", s: { ...base, color: NO, fill: "FCE4E4" } };
        case "excused":
          return { v: t.excused.slice(0, 1) === "E" ? "E" : "ع", s: { ...base, color: EX, size: 10 } };
        default:
          return { v: MARK[cell.state] ?? "–", s: { ...base, bold: false, color: "B8BFD0" } };
      }
    };
    const number = (value: number, c: string, extra: XStyle = {}) => ({ v: value, s: { fill: "EEF2F8", h: "center" as const, bold: value > 0, color: value > 0 ? c : "B8BFD0", ...extra } });
    return {
      height: 21,
      cells: [
        { v: at + 1, s: { fill: zebra, h: "center", color: MUTED, size: 10 } },
        { v: row.student.name, s: { fill: zebra, bold: true, color: INK, indent: 1 } },
        { v: row.student.code ?? "—", s: { fill: zebra, h: "center", color: MUTED, size: 10 } },
        ...sessions.map((session) => mark(cells.get(session._id))),
        number(s.present, OK, { edge: INK }),
        number(s.late, LATE),
        number(s.absent, NO),
        number(s.excused, EX),
        { v: s.rate ?? "—", s: { fill: "EEF2F8", h: "center", bold: true, numFmt: "0%", color: rateColor(s.rate) } },
      ],
    };
  });
  const legendAt = H + 1 + body.length + 1;
  merges.push([legendAt, 0, legendAt, width - 1]);
  return {
    name: sheetName(column.title, taken),
    rtl: input.locale !== "en",
    rows: [...head.rows, { cells: [], height: 6 }, header, ...body, { cells: [], height: 6 }, { cells: [{ v: t.detailLegend, s: { color: MUTED, size: 9, border: "none", indent: 1 } }], height: 20 }],
    cols: [5, 28, 12, ...sessions.map(() => 7.5), 9, 9, 9, 9, 10],
    merges,
    freeze: { rows: H + 1, cols: 2 },
    landscape: true,
    printTitles: [H, H],
    footer: t.footer,
  };
}

function dataSheet(input: ExcelInput, taken: Set<string>): XSheet {
  const { texts: t, primary } = input;
  const tag = input.locale === "en" ? "en-GB" : "ar-EG-u-nu-latn";
  const weekday = new Intl.DateTimeFormat(tag, { weekday: "long" });
  const time = new Intl.DateTimeFormat(tag, { hour: "numeric", minute: "2-digit" });
  const cairo = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date(iso));
  const headStyle: XStyle = { bold: true, color: "FFFFFF", fill: primary, h: "center" };
  const tone: Partial<Record<SheetState, string>> = { present: OK, late: LATE, absent: NO, excused: EX };
  const lines: XRow[] = [];
  input.rows.forEach((row) => {
    row.cells.forEach((cell, columnAt) => {
      if (!cell) return;
      const column = input.columns[columnAt];
      const byId = new Map(column.sessions.map((session) => [session._id, session]));
      for (const mark of cell.cells) {
        const session = byId.get(mark.session);
        if (!session) continue;
        lines.push({
          cells: [
            row.student.name,
            row.student.code ?? "",
            column.title,
            session.instructorName ?? "",
            session.groupName ?? "",
            cairo(session.startsAt),
            weekday.format(new Date(session.startsAt)),
            time.format(new Date(session.startsAt)),
            { v: t.stateText(mark.state), s: { color: tone[mark.state] ?? MUTED, bold: true } },
            mark.state === "late" ? mark.lateMinutes : null,
          ],
        });
      }
    });
  });
  lines.sort((a, b) => String(a.cells[5]).localeCompare(String(b.cells[5])) || String(a.cells[0]).localeCompare(String(b.cells[0])));
  return {
    name: sheetName(t.dataSheet, taken),
    rtl: input.locale !== "en",
    rows: [
      {
        height: 24,
        cells: [t.student, t.code, t.course, t.instructor, t.group, t.date, t.weekday, t.time, t.status, t.lateMinutes].map((v) => ({ v, s: headStyle })),
      },
      ...lines,
    ],
    cols: [28, 12, 30, 22, 26, 12, 12, 10, 14, 12],
    freeze: { rows: 1, cols: 0 },
    filter: lines.length ? { row: 0, from: 0, to: 9, last: lines.length } : undefined,
    landscape: true,
    printTitles: [0, 0],
    footer: t.footer,
  };
}

export async function attendanceWorkbook(input: ExcelInput): Promise<Blob> {
  const taken = new Set<string>();
  const sheets: XSheet[] = [summarySheet(input, taken)];
  input.columns.forEach((_, at) => {
    const sheet = detailSheet(input, at, taken);
    if (sheet) sheets.push(sheet);
  });
  sheets.push(dataSheet(input, taken));
  return buildXlsx(sheets, { title: input.heading });
}

export const excelFileName = (heading: string, period: string) => `${heading} — ${period}`.replace(/[\\/:*?"<>|]/g, "-").slice(0, 120) + ".xlsx";

export type { SheetStudent };
