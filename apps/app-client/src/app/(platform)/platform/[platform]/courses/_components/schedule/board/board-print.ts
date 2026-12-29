import type {
  BoardEntry,
  ScheduleBoard,
} from "../../../_hooks/use-schedule-board";
import {
  clock,
  entryColor,
  dayName,
  minutesOf,
  orderedDays,
  timeOf,
} from "./board-math";

type Names = {
  course: Map<string, string>;
  instructor: Map<string, string>;
  group: Map<string, string>;
  room: Map<string, string>;
};

export type Labels = {
  title: string;
  term: string | null;
  time: string;
  day: string;
  online: string;
  platformName: string;
  logoUrl: string | null;
  primary: string;
  printedOn: string;
  empty: string;
  pageOf: (page: number, total: number) => string;
};

const esc = (value: string) =>
  value.replace(
    /[&<>"]/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!,
  );
const endOf = (entry: BoardEntry) =>
  timeOf(minutesOf(entry.start) + entry.durationMin);

type Density = "full" | "tight" | "line";

function cell(
  entries: BoardEntry[],
  names: Names,
  hide: "instructor" | "group" | null,
  colorBy: ScheduleBoard["colorBy"],
) {
  return entries
    .map((entry) => {
      const color = entryColor(names, colorBy, entry);
      const teacher = hide !== "instructor" && entry.instructor ? names.instructor.get(entry.instructor) ?? "" : "";
      const group = hide !== "group" && entry.group ? names.group.get(entry.group) ?? "" : "";
      return `<div class="s" style="--c:${color}">
        <b>${esc((entry.course && names.course.get(entry.course)) || entry.title)}</b>
        ${teacher || group ? `<span>${teacher ? `<i>${esc(teacher)}</i>` : ""}${group ? `<em>${esc(group)}</em>` : ""}</span>` : ""}
      </div>`;
    })
    .join("");
}

const document_ = (labels: Labels, pages: string[], locale: string) => `<!doctype html>
<html lang="${locale}" dir="${locale === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8" /><title>${esc(labels.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 landscape; margin: 8mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  :root { --p: ${labels.primary}; --ink: #141a2e; --muted: #667089; --line: #d9deea; }
  html, body { margin: 0; }
  body { font: 11px/1.4 "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif; color: var(--ink); }
  .sheet { height: 193mm; display: flex; flex-direction: column; gap: 2.5mm; overflow: hidden; }
  .sheet + .sheet { break-before: page; }
  header.top {
    display: flex; align-items: center; gap: 3.5mm; padding: 2.6mm 4mm; border-radius: 3.5mm; color: #fff;
    background: linear-gradient(135deg, var(--p), color-mix(in oklab, var(--p) 62%, #000));
  }
  header.top img { width: 11mm; height: 11mm; border-radius: 2.5mm; object-fit: contain; background: #fff; padding: 0.8mm; }
  header.top .mark { width: 11mm; height: 11mm; border-radius: 2.5mm; display: grid; place-items: center; background: rgb(255 255 255 / .18); font-weight: 700; font-size: 18px; }
  header.top .who { display: grid; gap: 0.3mm; }
  header.top .who small { opacity: .85; font-size: 11px; }
  header.top h1 { margin: 0; font-size: 19px; line-height: 1.2; }
  header.top .tags { margin-inline-start: auto; display: flex; gap: 2mm; }
  header.top .tag { padding: 1.2mm 3.5mm; border-radius: 999px; background: rgb(255 255 255 / .18); font-size: 11px; white-space: nowrap; }
  table {
    flex: 1 1 auto; width: 100%; height: 100%; border-collapse: separate; border-spacing: 0; table-layout: fixed;
    border: 0.45mm solid color-mix(in oklab, var(--p) 35%, var(--line)); border-radius: 3mm; overflow: hidden;
  }
  th, td { padding: calc(var(--k) * 1.1mm) 1.3mm; vertical-align: middle; border-bottom: 0.25mm solid var(--line); border-inline-start: 0.25mm solid var(--line); }
  tr > :first-child { border-inline-start: 0; }
  thead th { height: 9mm; background: var(--p); color: #fff; font-size: calc(var(--k) * 12.5px); font-weight: 700; padding: 1.8mm 1.3mm; border-color: color-mix(in oklab, var(--p) 80%, #fff); }
  .day { width: 21mm; }
  .time { width: 25mm; }
  tbody th.day { font-size: calc(var(--k) * 14px); font-weight: 700; color: color-mix(in oklab, var(--p) 75%, #000); background: color-mix(in oklab, var(--p) 9%, #fff); }
  td.time { text-align: center; font-weight: 600; font-size: calc(var(--k) * 11.5px); line-height: 1.25; color: color-mix(in oklab, var(--p) 70%, #000); background: color-mix(in oklab, var(--p) 4%, #fff); font-variant-numeric: tabular-nums; }
  td.time small { display: block; font-weight: 500; font-size: .86em; opacity: .8; }
  tbody.block { break-inside: avoid; }
  tbody.block + tbody.block > tr:first-child > * { border-top: 0.7mm solid color-mix(in oklab, var(--p) 45%, #fff); }
  tbody tr:nth-child(even) td:not(.time) { background: color-mix(in oklab, var(--p) 2.5%, #fff); }
  td.none { color: var(--muted); text-align: center; font-size: calc(var(--k) * 11px); }
  .s { padding: calc(var(--k) * 1.2mm) 1.8mm; border-radius: 1.6mm; border-inline-start: 1mm solid var(--c); background: color-mix(in oklab, var(--c) 10%, #fff); overflow: hidden; }
  .s + .s { margin-top: 0.9mm; }
  .s b { display: block; font-size: calc(var(--k) * 12.5px); line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .s span { display: flex; align-items: center; gap: 1.5mm; min-width: 0; font-size: calc(var(--k) * 10.5px); line-height: 1.35; color: #333a52; }
  .s i { font-style: normal; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .s em { flex: none; padding: 0 1.6mm; border-radius: 999px; font-style: normal; font-size: .92em; white-space: nowrap; background: color-mix(in oklab, var(--c) 16%, #fff); color: color-mix(in oklab, var(--c) 70%, #000); }
  .tight .s { padding: calc(var(--k) * 0.7mm) 1.6mm; }
  .tight .s b { line-height: 1.15; }
  .tight .s span { line-height: 1.2; }
  .line .time { width: 33mm; }
  .line td.time { white-space: nowrap; }
  .line td.time small { display: inline; margin-inline-start: 1mm; font-size: 1em; opacity: 1; }
  .line .s { display: flex; align-items: baseline; gap: 1.6mm; }
  .line .s b { flex: 0 1 auto; min-width: 0; }
  .line .s span { flex: 1 1 0; min-width: 0; }
  footer { display: flex; justify-content: space-between; color: var(--muted); font-size: 10px; }
  footer b { color: var(--p); }
</style></head><body>
${pages.join("\n")}
</body></html>`;

const sheet = (labels: Labels, table: string, k: number, density: Density, page: number, total: number) => `<section class="sheet ${density}" style="--k:${k.toFixed(2)}">
<header class="top">
  ${labels.logoUrl ? `<img src="${esc(labels.logoUrl)}" alt="" />` : `<span class="mark">${esc(labels.platformName.trim().charAt(0))}</span>`}
  <div class="who"><small>${esc(labels.platformName)}</small><h1>${esc(labels.title)}</h1></div>
  <div class="tags">
    ${labels.term ? `<span class="tag">${esc(labels.term)}</span>` : ""}
    ${total > 1 ? `<span class="tag">${esc(labels.pageOf(page, total))}</span>` : ""}
  </div>
</header>
${table}
<footer><span>${esc(labels.printedOn)}</span><span>academy<b>OS</b></span></footer>
</section>`;

const ROWS_MM = 150;
const CARD_MM: Record<Density, number> = { full: 11, tight: 8.6, line: 6.6 };
const TIME_MM: Record<Density, number> = { full: 8.4, tight: 8.4, line: 5.6 };
const rowHeight = (cards: number, density: Density) => Math.max(Math.max(cards, 1) * CARD_MM[density], TIME_MM[density]) + 2.8;
const K_MIN = 0.82;
const K_MAX = 1.45;

function paginate(days: number[][], columns: number): { days: number[]; k: number; density: Density }[] {
  const need = (group: number[][], density: Density) =>
    group.reduce((sum, rows) => sum + rows.reduce((s, cards) => s + rowHeight(cards, density), 0), 0);
  const fit = (group: number[][], density: Density) => Math.min(K_MAX, ROWS_MM / Math.max(need(group, density), 1));
  const compact: Density = columns <= 3 ? "line" : "tight";
  const all = days.map((_, index) => index);
  for (const density of ["full", compact] as const) {
    const k = fit(days, density);
    if (k >= K_MIN) return [{ days: all, k, density }];
  }
  const ok = (group: number[]) => fit(group.map((i) => days[i]), compact) >= K_MIN;
  const splits = (from: number, parts: number): number[][][] => {
    if (parts === 1) return ok(all.slice(from)) ? [[all.slice(from)]] : [];
    const out: number[][][] = [];
    for (let end = from + 1; end <= all.length - parts + 1; end += 1) {
      const head = all.slice(from, end);
      if (!ok(head)) break;
      for (const rest of splits(end, parts - 1)) out.push([head, ...rest]);
    }
    return out;
  };
  let best: number[][] | null = null;
  for (let parts = 2; parts <= all.length && !best; parts += 1) {
    const options = splits(0, parts);
    if (!options.length) continue;
    const score = (option: number[][]) => Math.min(...option.map((group) => fit(group.map((i) => days[i]), compact)));
    best = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  }
  const groups = best ?? all.map((index) => [index]);
  return groups.map((group) => {
    const rows = group.map((i) => days[i]);
    const full = fit(rows, "full");
    return full >= K_MIN
      ? { days: group, k: full, density: "full" as const }
      : { days: group, k: Math.max(0.6, fit(rows, compact)), density: compact };
  });
}

export function boardSheet(
  source: ScheduleBoard,
  rooms: { _id: string; name: string }[],
  names: Names,
  labels: Labels,
  locale: string,
  options: {
    entries?: BoardEntry[];
    online?: "auto" | "only";
    hide?: "instructor" | "group" | null;
  } = {},
): string {
  const entries = (options.entries ?? source.entries).filter((entry) => !entry.once);
  const hasOnline = options.online === "only" || entries.some((entry) => entry.mode === "ONLINE");
  const columns = [
    ...(options.online === "only" ? [] : rooms.map((room) => ({ key: room._id, label: room.name }))),
    ...(hasOnline ? [{ key: "online", label: labels.online }] : []),
  ];
  const colOf = (entry: BoardEntry) => (entry.mode === "ONLINE" ? "online" : (entry.room ?? "online"));

  const days = orderedDays(source.settings.workDays).map((day) => {
    const mine = entries.filter((entry) => entry.weekday === day);
    const ranges = [
      ...new Map(mine.map((entry) => [`${entry.start}-${endOf(entry)}`, { start: entry.start, end: endOf(entry) }])).values(),
    ].sort((a, b) => minutesOf(a.start) - minutesOf(b.start) || minutesOf(a.end) - minutesOf(b.end));
    const at = (range: { start: string; end: string }, key: string) =>
      mine.filter((entry) => entry.start === range.start && endOf(entry) === range.end && colOf(entry) === key);
    const cards = ranges.length ? ranges.map((range) => Math.max(1, ...columns.map((column) => at(range, column.key).length))) : [1];
    return { day, ranges, at, cards };
  });

  const block = ({ day, ranges, at }: (typeof days)[number]) => {
    const dayCell = (span: number) => `<th class="day" rowspan="${span}">${esc(dayName(day, locale))}</th>`;
    if (!ranges.length) {
      return `<tbody class="block"><tr>${dayCell(1)}<td class="time"></td><td class="none" colspan="${Math.max(columns.length, 1)}">${esc(labels.empty)}</td></tr></tbody>`;
    }
    return `<tbody class="block">${ranges
      .map(
        (range, index) => `<tr>
          ${index === 0 ? dayCell(ranges.length) : ""}
          <td class="time">${clock(range.start, locale)}<small>– ${clock(range.end, locale)}</small></td>
          ${columns.map((column) => `<td>${cell(at(range, column.key), names, options.hide ?? null, source.colorBy)}</td>`).join("")}
        </tr>`,
      )
      .join("")}</tbody>`;
  };

  const head = `<thead><tr><th class="day">${esc(labels.day)}</th><th class="time">${esc(labels.time)}</th>${columns
    .map((column) => `<th>${esc(column.label)}</th>`)
    .join("")}</tr></thead>`;
  const pages = paginate(days.map((row) => row.cards), columns.length);
  return document_(
    labels,
    pages.map((page, index) =>
      sheet(labels, `<table>${head}${page.days.map((i) => block(days[i])).join("")}</table>`, page.k, page.density, index + 1, pages.length),
    ),
    locale,
  );
}
