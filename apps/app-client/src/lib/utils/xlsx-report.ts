import { type XCell, type XRow, type XSheet, type XStyle, type XValue, sheetName, tint } from "./xlsx";

export type ReportKind = "text" | "muted" | "money" | "int" | "pct" | "change";

export type ReportColumn<T> = {
  header: string;
  width: number;
  value: (row: T) => XValue;
  kind?: ReportKind;
  total?: "sum" | ((rows: T[]) => XValue);
  bar?: boolean;
};

export type ReportFrame = {
  rtl: boolean;
  title: string;
  subtitle: string;
  chips: string[];
  primary: string;
  footer: string;
  taken: Set<string>;
};

const INK = "141A2E";
const MUTED = "667089";
const OK = "059669";
const MID = "D97706";
const LOW = "DC2626";
const ZEBRA = "F7F9FC";
const TOTAL_FILL = "EEF2F8";

export const rateColor = (rate: number | null | undefined, good = 0.85, fair = 0.6) =>
  rate === null || rate === undefined ? MUTED : rate >= good ? OK : rate >= fair ? MID : LOW;

const blank = (count: number, s?: XStyle): XCell[] => Array.from({ length: Math.max(0, count) }, () => ({ v: null, s }));

function banner(frame: ReportFrame, width: number, heading: string): { rows: XRow[]; merges: [number, number, number, number][] } {
  const soft = tint(frame.primary, 0.2);
  const pale = tint(frame.primary, 0.9);
  return {
    rows: [
      { cells: [{ v: heading, s: { bold: true, size: 16, color: "FFFFFF", fill: frame.primary, border: "none", indent: 1 } }, ...blank(width - 1, { fill: frame.primary, border: "none" })], height: 34 },
      { cells: [{ v: frame.subtitle, s: { color: "FFFFFF", fill: soft, border: "none", indent: 1, size: 10 } }, ...blank(width - 1, { fill: soft, border: "none" })], height: 20 },
      {
        cells: [{ v: frame.chips.join("    |    "), s: { color: INK, fill: pale, border: "none", indent: 1, size: 10, wrap: true } }, ...blank(width - 1, { fill: pale, border: "none" })],
        height: frame.chips.length ? 26 : 8,
      },
      { cells: [], height: 8 },
    ],
    merges: [0, 1, 2].map((r) => [r, 0, r, width - 1] as [number, number, number, number]),
  };
}

const MONEY = "#,##0.00";

function styleFor(kind: ReportKind | undefined, value: XValue, base: XStyle): XStyle {
  switch (kind) {
    case "money":
      return { ...base, numFmt: MONEY, h: "center", color: typeof value === "number" && value ? INK : "B8BFD0" };
    case "int":
      return { ...base, h: "center", color: typeof value === "number" && value ? INK : "B8BFD0" };
    case "pct":
      return { ...base, numFmt: "0%", h: "center", bold: true, color: rateColor(typeof value === "number" ? value : null) };
    case "change":
      return { ...base, numFmt: '+0%;-0%;0%', h: "center", bold: true, color: typeof value === "number" ? (value > 0 ? OK : value < 0 ? LOW : MUTED) : MUTED };
    case "muted":
      return { ...base, color: MUTED, size: 10 };
    default:
      return { ...base, color: INK, indent: 1 };
  }
}

export function tableSheet<T>(frame: ReportFrame, name: string, heading: string, columns: ReportColumn<T>[], rows: T[], empty: string, totalLabel: string): XSheet {
  const width = columns.length;
  const head = banner(frame, width, heading);
  const H = head.rows.length;
  const headStyle: XStyle = { bold: true, color: "FFFFFF", fill: frame.primary, h: "center", wrap: true, size: 10, bottom: tint(frame.primary, 0.35) };
  const header: XRow = { cells: columns.map((column) => ({ v: column.header, s: headStyle })), height: 30 };

  const body: XRow[] = rows.length
    ? rows.map((row, at) => {
        const base: XStyle = { fill: at % 2 ? ZEBRA : undefined };
        return {
          height: 20,
          cells: columns.map((column) => {
            const value = column.value(row);
            return { v: value ?? (column.kind === "pct" ? "—" : value), s: styleFor(column.kind, value, base) };
          }),
        };
      })
    : [{ cells: [{ v: empty, s: { color: MUTED, italic: true, h: "center" } }, ...blank(width - 1)], height: 26 }];
  const merges = [...head.merges];
  if (!rows.length) merges.push([H + 1, 0, H + 1, width - 1]);

  const hasTotal = rows.length > 0 && columns.some((column) => column.total);
  const totalStyle: XStyle = { bold: true, fill: TOTAL_FILL, bottom: frame.primary };
  const total: XRow | null = hasTotal
    ? {
        height: 24,
        cells: columns.map((column, at) => {
          if (at === 0) return { v: totalLabel, s: { ...totalStyle, color: INK, indent: 1 } };
          if (!column.total) return { v: null, s: totalStyle };
          const value =
            column.total === "sum"
              ? rows.reduce((sum, row) => sum + (Number(column.value(row)) || 0), 0)
              : column.total(rows);
          return { v: value ?? "—", s: styleFor(column.kind, value, totalStyle) };
        }),
      }
    : null;

  const first = H + 1;
  const last = H + body.length;
  return {
    name: sheetName(name, frame.taken),
    rtl: frame.rtl,
    rows: [...head.rows, header, ...body, ...(total ? [total] : [])],
    cols: columns.map((column) => column.width),
    merges,
    freeze: { rows: H + 1, cols: 0 },
    filter: rows.length ? { row: H, from: 0, to: width - 1, last } : undefined,
    dataBars: rows.length > 1
      ? columns.flatMap((column, at) => (column.bar ? [{ from: first, to: last, col: at, color: column.kind === "pct" ? "34D399" : tint(frame.primary, 0.35) }] : []))
      : [],
    landscape: width > 5,
    printTitles: [H, H],
    footer: frame.footer,
  };
}

export type KpiItem = { label: string; value: XValue; kind?: ReportKind; note?: string };

export function kpiSheet(frame: ReportFrame, name: string, items: KpiItem[], heading = frame.title): XSheet {
  const width = 3;
  const head = banner(frame, width, heading);
  const rows: XRow[] = [...head.rows];
  const merges = [...head.merges];
  items.forEach((item, at) => {
    const fill = at % 2 ? ZEBRA : "FFFFFF";
    const value = styleFor(item.kind, item.value, { fill, size: 15, bold: true });
    rows.push({
      height: 30,
      cells: [
        { v: item.label, s: { fill, bold: true, color: INK, indent: 1, size: 11, edge: frame.primary } },
        { v: item.value ?? "—", s: { ...value, size: 15, bold: true } },
        { v: item.note ?? "", s: { fill, color: MUTED, size: 10, indent: 1, wrap: true } },
      ],
    });
  });
  return {
    name: sheetName(name, frame.taken),
    rtl: frame.rtl,
    rows,
    cols: [34, 22, 46],
    merges,
    landscape: false,
    footer: frame.footer,
  };
}
