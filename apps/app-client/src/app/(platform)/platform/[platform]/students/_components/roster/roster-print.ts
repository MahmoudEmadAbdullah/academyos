export type RosterPrintColumn = { key: string; label: string; width?: string; align?: "center" | "start"; blank?: boolean };
export type RosterPrintSection = { title: string | null; subtitle: string | null; rows: Record<string, string>[] };

export type RosterPrintLabels = {
  locale: string;
  platformName: string;
  logoUrl: string | null;
  primary: string;
  title: string;
  chips: string[];
  confidential: string;
  printedOn: string;
  signature: string;
  stamp: string;
  empty: string;
  pageOf: (page: number, total: number) => string;
};

const esc = (value: string) => value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

export function rosterDocument(columns: RosterPrintColumn[], sections: RosterPrintSection[], labels: RosterPrintLabels): string {
  const fit = new Set(["code", "phone", "gphone", "idx", "joined"]);
  const head = `<tr>${columns
    .map(
      (column) =>
        `<th class="${fit.has(column.key) ? "fit" : ""}" style="${column.width && !fit.has(column.key) ? `width:${column.width};` : ""}text-align:${column.align === "center" ? "center" : "start"}">${esc(column.label)}</th>`,
    )
    .join("")}</tr>`;
  const pages = sections.map((section, at) => {
    const body = section.rows.length
      ? section.rows
          .map(
            (row) =>
              `<tr>${columns
                .map((column) => {
                  const value = row[column.key] ?? "";
                  const blank = column.blank && !value;
                  return `<td class="${blank ? "line" : ""} ${column.key}" style="text-align:${column.align === "center" ? "center" : "start"}">${esc(value)}</td>`;
                })
                .join("")}</tr>`,
          )
          .join("")
      : `<tr><td colspan="${columns.length}" class="empty">${esc(labels.empty)}</td></tr>`;
    return `<section class="page">
<header class="top">
  ${labels.logoUrl ? `<img src="${esc(labels.logoUrl)}" alt="" />` : `<span class="mark">${esc(labels.platformName.trim().charAt(0))}</span>`}
  <div class="who"><small>${esc(labels.platformName)}</small><h1>${esc(labels.title)}</h1></div>
  ${sections.length > 1 ? `<span class="tag">${esc(labels.pageOf(at + 1, sections.length))}</span>` : ""}
</header>
<div class="ctx">${labels.chips.map((chip) => `<span>${esc(chip)}</span>`).join("")}<em>${esc(labels.confidential)}</em></div>
${section.title ? `<h2>${esc(section.title)}${section.subtitle ? `<small>${esc(section.subtitle)}</small>` : ""}</h2>` : ""}
<table><thead>${head}</thead><tbody>${body}</tbody></table>
<div class="sign"><span>${esc(labels.signature)}</span><span>${esc(labels.stamp)}</span></div>
<footer><span>${esc(labels.printedOn)}</span><span>academy<b>OS</b></span></footer>
</section>`;
  });

  return `<!doctype html>
<html lang="${labels.locale}" dir="${labels.locale === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8" /><title>${esc(labels.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: A4 landscape; margin: 9mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  :root { --p: ${labels.primary}; --ink: #141a2e; --muted: #667089; --line: #d9deea; }
  html, body { margin: 0; }
  body { font: 10.5px/1.45 "IBM Plex Sans Arabic", "Segoe UI", Tahoma, sans-serif; color: var(--ink); }
  .page + .page { break-before: page; }
  header.top { display: flex; align-items: center; gap: 3.5mm; padding: 2.6mm 4mm; border-radius: 3.5mm; color: #fff; margin-bottom: 2.5mm;
    background: linear-gradient(135deg, var(--p), color-mix(in oklab, var(--p) 62%, #000)); }
  header.top img { width: 11mm; height: 11mm; border-radius: 2.5mm; object-fit: contain; background: #fff; padding: 0.8mm; }
  header.top .mark { width: 11mm; height: 11mm; border-radius: 2.5mm; display: grid; place-items: center; background: rgb(255 255 255 / .18); font-weight: 700; font-size: 18px; }
  header.top .who { display: grid; gap: 0.3mm; min-width: 0; flex: 1; }
  header.top .who small { opacity: .85; font-size: 11px; }
  header.top h1 { margin: 0; font-size: 18px; line-height: 1.2; }
  header.top .tag { padding: 1.2mm 3.5mm; border-radius: 999px; background: rgb(255 255 255 / .18); font-size: 11px; white-space: nowrap; }
  .ctx { display: flex; flex-wrap: wrap; align-items: center; gap: 1.5mm; margin-bottom: 3mm; }
  .ctx span { padding: 0.8mm 3mm; border-radius: 999px; background: color-mix(in oklab, var(--p) 9%, #fff); border: 0.25mm solid color-mix(in oklab, var(--p) 22%, #fff); font-size: 10px; }
  .ctx em { margin-inline-start: auto; font-style: normal; color: #b42318; font-size: 9.5px; font-weight: 600; }
  h2 { margin: 0 0 2mm; font-size: 14px; color: color-mix(in oklab, var(--p) 75%, #000); }
  h2 small { font-weight: 500; color: var(--muted); margin-inline-start: 2mm; font-size: 11px; }
  table { font-size: 10.5px; width: 100%; border-collapse: separate; border-spacing: 0; border: 0.4mm solid color-mix(in oklab, var(--p) 35%, var(--line)); border-radius: 3mm; overflow: hidden; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { padding: 1.6mm 2mm; border-bottom: 0.25mm solid var(--line); border-inline-start: 0.25mm solid var(--line); vertical-align: middle; }
  tr > :first-child { border-inline-start: 0; }
  tbody tr:last-child > * { border-bottom: 0; }
  thead th { background: var(--p); color: #fff; font-weight: 700; font-size: 10.5px; border-color: color-mix(in oklab, var(--p) 80%, #fff); }
  tbody tr:nth-child(even) td { background: color-mix(in oklab, var(--p) 3%, #fff); }
  td.name { font-weight: 600; font-size: 11px; }
  td.idx, td.code, td.phone, td.gphone, td.joined { font-variant-numeric: tabular-nums; color: #333a52; }
  td.code, td.phone, td.gphone { direction: ltr; unicode-bidi: isolate; }
  th.fit, td.code, td.phone, td.gphone, td.idx, td.joined { white-space: nowrap; width: 1%; }
  td.idx { color: var(--muted); text-align: center; }
  td.line { height: 9mm; background-image: linear-gradient(to top, #9aa3b5 0.25mm, transparent 0.25mm) !important; background-size: 100% 100%; }
  td.empty { text-align: center; color: var(--muted); padding: 6mm; }
  .sign { display: flex; justify-content: space-between; margin-top: 9mm; font-size: 11px; color: var(--muted); }
  .sign span { border-top: 0.3mm solid #9aa3b5; padding-top: 1.5mm; min-width: 55mm; text-align: center; }
  footer { display: flex; justify-content: space-between; color: var(--muted); font-size: 9.5px; margin-top: 3mm; }
  footer b { color: var(--p); }
</style></head><body>${pages.join("\n")}</body></html>`;
}
