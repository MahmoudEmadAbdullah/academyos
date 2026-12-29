import type { SheetCell, SheetSession, SheetState } from "../../_hooks/use-attendance";

export type PrintLabels = {
  locale: string;
  platformName: string;
  logoUrl: string | null;
  primary: string;
  period: string;
  printedOn: string;
  student: string;
  code: string;
  rate: string;
  present: string;
  late: string;
  absent: string;
  excused: string;
  excusedMark: string;
  unmarked: string;
  sep: string;
  date: string;
  time: string;
  session: string;
  status: string;
  guardian: string;
  groups: string;
  legend: string;
  noData: string;
  reportTitle: string;
  reportNote: string;
  pageOf: (page: number, total: number) => string;
  lateBy: (minutes: number) => string;
  stateText: (state: SheetState) => string;
  total: string;
  average: string;
  notEnrolled: string;
  lateOf: string;
  excusedOf: string;
};

export type SummaryColumn = { title: string; subtitle: string | null; color: string };

export type SummaryRow = {
  name: string;
  code: string | null;
  cells: (Summary | null)[];
  total: Summary;
};

export type Summary = { present: number; late: number; absent: number; excused: number; unmarked: number; rate: number | null };

export type MatrixSection = {
  title: string;
  subtitle: string | null;
  sessions: SheetSession[];
  rows: { name: string; code: string | null; cells: Map<string, SheetCell>; summary: Summary }[];
};

export type StudentReport = {
  name: string;
  code: string | null;
  guardianName: string | null;
  groups: string[];
  summary: Summary;
  lines: { session: SheetSession; cell: SheetCell }[];
};

const esc = (value: string) => value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

const COLUMNS_PER_PAGE = 18;

const tag = (locale: string) => (locale === "en" ? "en-GB" : "ar-EG");
const pct = (rate: number | null, locale: string) =>
  rate === null ? "—" : new Intl.NumberFormat(tag(locale), { style: "percent", maximumFractionDigits: 0 }).format(rate);
const num = (value: number, locale: string) => new Intl.NumberFormat(tag(locale)).format(value);

function mark(cell: SheetCell | undefined, labels: PrintLabels): string {
  if (!cell) return `<td class="m na"></td>`;
  switch (cell.state) {
    case "present":
      return `<td class="m ok">✓</td>`;
    case "late":
      return `<td class="m late">✓${cell.lateMinutes ? `<small>${num(cell.lateMinutes, labels.locale)}′</small>` : ""}</td>`;
    case "absent":
      return `<td class="m no">✗</td>`;
    case "excused":
      return `<td class="m ex">${esc(labels.excusedMark)}</td>`;
    default:
      return `<td class="m un">–</td>`;
  }
}

const tone = (rate: number | null) => (rate === null ? "" : rate >= 0.85 ? "good" : rate >= 0.65 ? "fair" : "low");

const styles = (labels: PrintLabels, landscape: boolean) => `
  @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 8mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  :root { --p: ${labels.primary}; --ink: #141a2e; --muted: #667089; --line: #d9deea; --ok: #059669; --late: #d97706; --no: #dc2626; --ex: #0284c7; }
  html, body { margin: 0; }
  body { font: 10.5px/1.4 "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif; color: var(--ink); }
  .page + .page { break-before: page; }
  header.top {
    display: flex; align-items: center; gap: 3.5mm; padding: 2.6mm 4mm; border-radius: 3.5mm; color: #fff; margin-bottom: 3mm;
    background: linear-gradient(135deg, var(--p), color-mix(in oklab, var(--p) 62%, #000));
  }
  header.top img { width: 11mm; height: 11mm; border-radius: 2.5mm; object-fit: contain; background: #fff; padding: 0.8mm; }
  header.top .mark { width: 11mm; height: 11mm; border-radius: 2.5mm; display: grid; place-items: center; background: rgb(255 255 255 / .18); font-weight: 700; font-size: 18px; }
  header.top .who { display: grid; gap: 0.3mm; min-width: 0; }
  header.top .who small { opacity: .85; font-size: 11px; }
  header.top h1 { margin: 0; font-size: 18px; line-height: 1.2; }
  header.top .tags { margin-inline-start: auto; display: flex; gap: 2mm; flex-wrap: wrap; justify-content: flex-end; }
  header.top .tag { padding: 1.2mm 3.5mm; border-radius: 999px; background: rgb(255 255 255 / .18); font-size: 11px; white-space: nowrap; }
  table { width: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed; border: 0.4mm solid color-mix(in oklab, var(--p) 35%, var(--line)); border-radius: 3mm; overflow: hidden; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { padding: 1.3mm 1mm; border-bottom: 0.25mm solid var(--line); border-inline-start: 0.25mm solid var(--line); vertical-align: middle; }
  tr > :first-child { border-inline-start: 0; }
  tbody tr:last-child > * { border-bottom: 0; }
  thead th { background: var(--p); color: #fff; font-weight: 700; border-color: color-mix(in oklab, var(--p) 80%, #fff); }
  thead th.d { font-size: 9.5px; line-height: 1.2; text-align: center; }
  thead th.d small { display: block; font-weight: 500; opacity: .85; }
  th.name, td.name { width: 44mm; text-align: start; }
  th.code, td.code { width: 19mm; text-align: center; color: var(--muted); font-variant-numeric: tabular-nums; }
  thead th.code { color: #fff; }
  td.name b { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 11px; }
  td.name small { color: var(--muted); direction: ltr; unicode-bidi: isolate; }
  th.sum, td.sum { width: 13mm; text-align: center; }
  tbody tr:nth-child(even) td { background: color-mix(in oklab, var(--p) 3%, #fff); }
  td.m { text-align: center; font-size: 15px; font-weight: 700; line-height: 1; }
  td.m small { display: block; font-size: 8px; font-weight: 600; margin-top: 0.4mm; }
  td.ok { color: var(--ok); } td.late { color: var(--late); } td.no { color: var(--no); background: color-mix(in oklab, var(--no) 6%, #fff) !important; }
  td.ex { color: var(--ex); font-size: 11px; } td.un { color: #b8bfd0; }
  td.na { background: repeating-linear-gradient(135deg, #f3f5f9 0 1.2mm, #fff 1.2mm 2.4mm) !important; }
  td.sum { font-weight: 700; font-variant-numeric: tabular-nums; }
  .good { color: var(--ok); } .fair { color: var(--late); } .low { color: var(--no); }
  .legend { display: flex; flex-wrap: wrap; gap: 4mm; margin-top: 2.5mm; color: var(--muted); font-size: 10px; }
  .legend b { font-size: 13px; margin-inline-end: 1mm; }
  footer { display: flex; justify-content: space-between; color: var(--muted); font-size: 9.5px; margin-top: 2.5mm; }
  footer b { color: var(--p); }
  h2.section { margin: 0 0 2mm; font-size: 14px; color: color-mix(in oklab, var(--p) 75%, #000); }
  h2.section small { font-weight: 500; color: var(--muted); margin-inline-start: 2mm; }
  .card { display: grid; grid-template-columns: 1fr auto; gap: 4mm; align-items: center; padding: 3.5mm 4mm; border: 0.3mm solid var(--line); border-radius: 3mm; margin-bottom: 3mm; }
  .card h2 { margin: 0; font-size: 17px; }
  .card dl { display: flex; flex-wrap: wrap; gap: 1mm 6mm; margin: 1.5mm 0 0; color: var(--muted); }
  .card dt { display: inline; } .card dd { display: inline; margin: 0; color: var(--ink); font-weight: 600; }
  .ring { width: 24mm; height: 24mm; border-radius: 50%; display: grid; place-items: center; text-align: center;
    background: conic-gradient(var(--c) calc(var(--v) * 1turn), #eef1f6 0); }
  .ring > div { width: 18.5mm; height: 18.5mm; border-radius: 50%; background: #fff; display: grid; place-content: center; }
  .ring b { font-size: 17px; line-height: 1; } .ring small { font-size: 9px; color: var(--muted); }
  .tiles { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2.5mm; margin-bottom: 3mm; }
  .tiles div { padding: 2.5mm; border-radius: 2.5mm; background: color-mix(in oklab, var(--c) 8%, #fff); border: 0.25mm solid color-mix(in oklab, var(--c) 25%, #fff); text-align: center; }
  .tiles b { display: block; font-size: 18px; color: var(--c); line-height: 1.1; } .tiles span { color: var(--muted); font-size: 10px; }
  table.lines td { font-size: 11px; } table.lines td .course { display: block; font-weight: 600; } table.lines td .by { display: block; color: var(--muted); font-size: 9.5px; } table.lines td.st { font-weight: 600; } table.lines td.st span { font-size: 14px; margin-inline-end: 1.5mm; }
  .ctx { display: flex; flex-wrap: wrap; gap: 1.5mm; margin: -1mm 0 3mm; }
  .ctx span { padding: 0.8mm 3mm; border-radius: 999px; background: color-mix(in oklab, var(--p) 9%, #fff); border: 0.25mm solid color-mix(in oklab, var(--p) 22%, #fff); font-size: 10px; }
  table.sum th.name, table.sum th.code { font-size: 11px; }
  table.sum td.name b { font-size: 11px; } table.sum td.code { font-size: 10px; }
  table.sum th.cg { text-align: center; font-size: 11px; line-height: 1.25; border-top: 1.2mm solid var(--c); }
  table.sum th.cg small { display: block; font-weight: 500; opacity: .85; font-size: 9px; }
  table.sum th.sub { font-size: 9.5px; text-align: center; background: color-mix(in oklab, var(--p) 80%, #fff); }
  table.sum td.n { text-align: center; font-weight: 700; font-size: 12px; font-variant-numeric: tabular-nums; }
  table.sum td.n sup { font-size: 7.5px; color: var(--late); margin-inline-start: 0.4mm; }
  table.sum td.n sub { font-size: 7.5px; color: var(--ex); margin-inline-start: 0.4mm; }
  table.sum td.p { color: var(--ok); } table.sum td.a { color: var(--no); } table.sum td.zero { color: #b8bfd0; font-weight: 500; }
  table.sum td.first, table.sum th.first { border-inline-start: 0.5mm solid color-mix(in oklab, var(--p) 40%, var(--line)); }
  table.sum td.tot { background: color-mix(in oklab, var(--p) 6%, #fff) !important; }
  table.sum tfoot td { font-size: 11px; font-weight: 700; text-align: center; background: color-mix(in oklab, var(--p) 5%, #fff); border-top: 0.4mm solid color-mix(in oklab, var(--p) 35%, var(--line)); }
  .note { margin-top: 3mm; padding: 2.5mm 3.5mm; border-radius: 2.5mm; background: color-mix(in oklab, var(--p) 6%, #fff); color: #333a52; font-size: 10.5px; }
`;

const header = (labels: PrintLabels, title: string, tags: string[]) => `<header class="top">
  ${labels.logoUrl ? `<img src="${esc(labels.logoUrl)}" alt="" />` : `<span class="mark">${esc(labels.platformName.trim().charAt(0))}</span>`}
  <div class="who"><small>${esc(labels.platformName)}</small><h1>${esc(title)}</h1></div>
  <div class="tags">${tags.filter(Boolean).map((value) => `<span class="tag">${esc(value)}</span>`).join("")}</div>
</header>`;

const context = (chips: string[]) => (chips.length ? `<div class="ctx">${chips.map((chip) => `<span>${esc(chip)}</span>`).join("")}</div>` : "");

const footer = (labels: PrintLabels) => `<footer><span>${esc(labels.printedOn)}</span><span>academy<b>OS</b></span></footer>`;

const wrap = (labels: PrintLabels, title: string, landscape: boolean, body: string) => `<!doctype html>
<html lang="${labels.locale}" dir="${labels.locale === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8" /><title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>${styles(labels, landscape)}</style></head><body>${body}</body></html>`;

const legend = (labels: PrintLabels) => `<div class="legend">
  <span><b style="color:var(--ok)">✓</b>${esc(labels.present)}</span>
  <span><b style="color:var(--late)">✓</b>${esc(labels.late)}</span>
  <span><b style="color:var(--no)">✗</b>${esc(labels.absent)}</span>
  <span><b style="color:var(--ex)">${esc(labels.excusedMark)}</b>${esc(labels.excused)}</span>
  <span><b style="color:#b8bfd0">–</b>${esc(labels.unmarked)}</span>
  <span>${esc(labels.legend)}</span>
</div>`;

export function matrixDocument(title: string, sections: MatrixSection[], labels: PrintLabels, chips: string[] = []): string {
  const day = new Intl.DateTimeFormat(tag(labels.locale), { day: "numeric", month: "numeric" });
  const weekday = new Intl.DateTimeFormat(tag(labels.locale), { weekday: "short" });
  const pages: string[] = [];
  for (const section of sections) {
    const chunks: SheetSession[][] = [];
    for (let i = 0; i < section.sessions.length; i += COLUMNS_PER_PAGE) chunks.push(section.sessions.slice(i, i + COLUMNS_PER_PAGE));
    chunks.forEach((chunk, index) => {
      const last = index === chunks.length - 1;
      const head = `<tr><th class="name">${esc(labels.student)}</th><th class="code">${esc(labels.code)}</th>${chunk
        .map((session) => `<th class="d">${esc(day.format(new Date(session.startsAt)))}<small>${esc(weekday.format(new Date(session.startsAt)))}</small></th>`)
        .join("")}${last ? `<th class="sum">${esc(labels.present)}</th><th class="sum">${esc(labels.absent)}</th><th class="sum">${esc(labels.rate)}</th>` : ""}</tr>`;
      const body = section.rows
        .map(
          (row) => `<tr><td class="name"><b>${esc(row.name)}</b></td><td class="code" dir="ltr">${esc(row.code ?? "—")}</td>${chunk
            .map((session) => mark(row.cells.get(session._id), labels))
            .join("")}${
            last
              ? `<td class="sum">${num(row.summary.present + row.summary.late, labels.locale)}</td><td class="sum">${num(row.summary.absent, labels.locale)}</td><td class="sum ${tone(row.summary.rate)}">${pct(row.summary.rate, labels.locale)}</td>`
              : ""
          }</tr>`,
        )
        .join("");
      pages.push(`<section class="page">
${header(labels, title, [labels.period, chunks.length > 1 ? labels.pageOf(index + 1, chunks.length) : ""])}
${context(chips)}
<h2 class="section">${esc(section.title)}${section.subtitle ? `<small>${esc(section.subtitle)}</small>` : ""}</h2>
<table><thead>${head}</thead><tbody>${body || `<tr><td colspan="${chunk.length + 2}">${esc(labels.noData)}</td></tr>`}</tbody></table>
${legend(labels)}
${footer(labels)}
</section>`);
    });
  }
  return wrap(labels, title, true, pages.join("\n") || `<section class="page">${header(labels, title, [labels.period])}<p>${esc(labels.noData)}</p></section>`);
}

const SUMMARY_COLUMNS_PER_PAGE = 7;

export function summaryDocument(title: string, columns: SummaryColumn[], rows: SummaryRow[], labels: PrintLabels, chips: string[] = []): string {
  const rateOf = (s: Summary) => (s.present + s.late + s.absent ? (s.present + s.late) / (s.present + s.late + s.absent) : null);
  const cell = (s: Summary | null) => {
    if (!s) return `<td class="na first"></td><td class="na"></td>`;
    const present = s.present + s.late;
    return `<td class="n p first ${present ? "" : "zero"}">${num(present, labels.locale)}${s.late ? `<sup>${num(s.late, labels.locale)}</sup>` : ""}</td>` +
      `<td class="n a ${s.absent ? "" : "zero"}">${num(s.absent, labels.locale)}${s.excused ? `<sub>${num(s.excused, labels.locale)}</sub>` : ""}</td>`;
  };
  const chunks: number[][] = [];
  for (let i = 0; i < columns.length; i += SUMMARY_COLUMNS_PER_PAGE) chunks.push(columns.slice(i, i + SUMMARY_COLUMNS_PER_PAGE).map((_, at) => i + at));
  if (!chunks.length) chunks.push([]);
  const pages = chunks.map((chunk, index) => {
    const last = index === chunks.length - 1;
    const head1 = `<tr><th class="name" rowspan="2">${esc(labels.student)}</th><th class="code" rowspan="2">${esc(labels.code)}</th>${chunk
      .map((at) => `<th class="cg first" colspan="2" style="--c:${columns[at].color}">${esc(columns[at].title)}${columns[at].subtitle ? `<small>${esc(columns[at].subtitle!)}</small>` : ""}</th>`)
      .join("")}${last ? `<th class="cg first" colspan="3" style="--c:#fff">${esc(labels.total)}</th>` : ""}</tr>`;
    const head2 = `<tr>${chunk.map(() => `<th class="sub first">${esc(labels.present)}</th><th class="sub">${esc(labels.absent)}</th>`).join("")}${
      last ? `<th class="sub first">${esc(labels.present)}</th><th class="sub">${esc(labels.absent)}</th><th class="sub">${esc(labels.rate)}</th>` : ""
    }</tr>`;
    const body = rows
      .map((row) => {
        const t = row.total;
        return `<tr><td class="name"><b>${esc(row.name)}</b></td><td class="code" dir="ltr">${esc(row.code ?? "—")}</td>${chunk.map((at) => cell(row.cells[at])).join("")}${
          last
            ? `<td class="n p first tot">${num(t.present + t.late, labels.locale)}</td><td class="n a tot ${t.absent ? "" : "zero"}">${num(t.absent, labels.locale)}</td><td class="sum tot ${tone(t.rate)}">${pct(t.rate, labels.locale)}</td>`
            : ""
        }</tr>`;
      })
      .join("");
    const averages = chunk
      .map((at) => {
        const totals = rows.map((row) => row.cells[at]).filter((value): value is Summary => Boolean(value));
        const sum = totals.reduce((acc, s) => ({ present: acc.present + s.present, late: acc.late + s.late, absent: acc.absent + s.absent, excused: 0, unmarked: 0, rate: null }), { present: 0, late: 0, absent: 0, excused: 0, unmarked: 0, rate: null } as Summary);
        const rate = rateOf(sum);
        return `<td colspan="2" class="first ${tone(rate)}">${pct(rate, labels.locale)}</td>`;
      })
      .join("");
    const all = rows.reduce((acc, row) => ({ present: acc.present + row.total.present, late: acc.late + row.total.late, absent: acc.absent + row.total.absent, excused: 0, unmarked: 0, rate: null }), { present: 0, late: 0, absent: 0, excused: 0, unmarked: 0, rate: null } as Summary);
    const foot = `<tr><td colspan="2" style="text-align:start">${esc(labels.average)}</td>${averages}${last ? `<td colspan="3" class="first ${tone(rateOf(all))}">${pct(rateOf(all), labels.locale)}</td>` : ""}</tr>`;
    return `<section class="page">
${header(labels, title, [labels.period, chunks.length > 1 ? labels.pageOf(index + 1, chunks.length) : ""])}
${context(chips)}
<table class="sum"><thead>${head1}${head2}</thead><tbody>${body || `<tr><td colspan="${chunk.length * 2 + 5}">${esc(labels.noData)}</td></tr>`}</tbody><tfoot>${foot}</tfoot></table>
<div class="legend">
  <span><b style="color:var(--ok)">${num(8, labels.locale)}</b>${esc(labels.present)}</span>
  <span><b style="color:var(--late);font-size:9px">${num(2, labels.locale)}</b>${esc(labels.lateOf)}</span>
  <span><b style="color:var(--no)">${num(2, labels.locale)}</b>${esc(labels.absent)}</span>
  <span><b style="color:var(--ex);font-size:9px">${num(1, labels.locale)}</b>${esc(labels.excusedOf)}</span>
  <span>${esc(labels.notEnrolled)}</span>
</div>
${footer(labels)}
</section>`;
  });
  return wrap(labels, title, true, pages.join("\n"));
}

export function studentReportsDocument(reports: StudentReport[], labels: PrintLabels): string {
  const date = new Intl.DateTimeFormat(tag(labels.locale), { weekday: "long", day: "numeric", month: "long" });
  const time = new Intl.DateTimeFormat(tag(labels.locale), { hour: "numeric", minute: "2-digit" });
  const color = (rate: number | null) => (rate === null ? "#b8bfd0" : rate >= 0.85 ? "var(--ok)" : rate >= 0.65 ? "var(--late)" : "var(--no)");
  const symbol: Record<string, string> = { present: "✓", late: "✓", absent: "✗", excused: labels.excusedMark, unmarked: "–", pending: "–", not_started: "–" };
  const tint: Record<string, string> = { present: "var(--ok)", late: "var(--late)", absent: "var(--no)", excused: "var(--ex)" };
  const pages = reports.map((report) => {
    const s = report.summary;
    const lines = report.lines
      .map(({ session, cell }) => {
        const text = cell.state === "late" && cell.lateMinutes ? `${labels.stateText(cell.state)}${labels.sep}${labels.lateBy(cell.lateMinutes)}` : labels.stateText(cell.state);
        return `<tr><td>${esc(date.format(new Date(session.startsAt)))}</td><td>${esc(time.format(new Date(session.startsAt)))}</td><td><b class="course">${esc(session.courseTitle ?? session.title)}</b>${
          session.instructorName || session.groupName
            ? `<small class="by">${esc([session.instructorName, session.groupName].filter(Boolean).join(labels.sep))}</small>`
            : ""
        }</td><td class="st" style="color:${tint[cell.state] ?? "var(--muted)"}"><span>${esc(symbol[cell.state] ?? "–")}</span>${esc(text)}</td></tr>`;
      })
      .join("");
    return `<section class="page">
${header(labels, labels.reportTitle, [labels.period])}
<div class="card">
  <div><h2>${esc(report.name)}</h2><dl>
    ${report.code ? `<span><dt>${esc(labels.code)}: </dt><dd dir="ltr">${esc(report.code)}</dd></span>` : ""}
    ${report.guardianName ? `<span><dt>${esc(labels.guardian)}: </dt><dd>${esc(report.guardianName)}</dd></span>` : ""}
    ${report.groups.length ? `<span><dt>${esc(labels.groups)}: </dt><dd>${esc(report.groups.join(labels.sep))}</dd></span>` : ""}
  </dl></div>
  <div class="ring" style="--v:${s.rate ?? 0};--c:${color(s.rate)}"><div><b style="color:${color(s.rate)}">${pct(s.rate, labels.locale)}</b><small>${esc(labels.rate)}</small></div></div>
</div>
<div class="tiles">
  <div style="--c:var(--ok)"><b>${num(s.present, labels.locale)}</b><span>${esc(labels.present)}</span></div>
  <div style="--c:var(--late)"><b>${num(s.late, labels.locale)}</b><span>${esc(labels.late)}</span></div>
  <div style="--c:var(--no)"><b>${num(s.absent, labels.locale)}</b><span>${esc(labels.absent)}</span></div>
  <div style="--c:var(--ex)"><b>${num(s.excused, labels.locale)}</b><span>${esc(labels.excused)}</span></div>
  <div style="--c:#8a93a8"><b>${num(s.unmarked, labels.locale)}</b><span>${esc(labels.unmarked)}</span></div>
</div>
<table class="lines"><thead><tr><th style="width:34%">${esc(labels.date)}</th><th style="width:14%">${esc(labels.time)}</th><th>${esc(labels.session)}</th><th style="width:22%">${esc(labels.status)}</th></tr></thead>
<tbody>${lines || `<tr><td colspan="4">${esc(labels.noData)}</td></tr>`}</tbody></table>
<p class="note">${esc(labels.reportNote)}</p>
${footer(labels)}
</section>`;
  });
  return wrap(labels, labels.reportTitle, false, pages.join("\n"));
}
