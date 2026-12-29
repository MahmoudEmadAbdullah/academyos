import type { CashClose } from "../../_hooks/use-tuition-cash";

export type CashSlipLabels = {
  locale: string;
  platformName: string;
  logoUrl: string | null;
  title: string;
  no: string;
  collector: string;
  period: string;
  receipts: string;
  reversed: string;
  expected: string;
  counted: string;
  diff: string;
  match: string;
  short: string;
  over: string;
  denominations: string;
  note: string;
  status: string;
  statusText: string;
  signCollector: string;
  signReceiver: string;
  money: (minor: number) => string;
  denomination: (valueMinor: number) => string;
};

const esc = (value: string) => value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

export function cashSlipDocument(close: CashClose, labels: CashSlipLabels): string {
  const time = new Intl.DateTimeFormat(labels.locale === "en" ? "en-GB" : "ar-EG", { dateStyle: "medium", timeStyle: "short" });
  const period = [close.from ? time.format(new Date(close.from)) : null, time.format(new Date(close.to))].filter(Boolean).join(" ← ");
  const diff = close.diffMinor === 0 ? labels.match : `${close.diffMinor < 0 ? labels.short : labels.over} ${labels.money(Math.abs(close.diffMinor))}`;
  const rows = (close.denominations ?? [])
    .map((row) => `<tr><td>${esc(labels.denomination(row.valueMinor))}</td><td class="c">× ${row.count}</td><td class="amt">${esc(labels.money(row.valueMinor * row.count))}</td></tr>`)
    .join("");
  return `<!doctype html>
<html lang="${labels.locale}" dir="${labels.locale === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8" /><title>${esc(labels.title)} ${close.closeNo}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  @page { size: 80mm auto; margin: 4mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; }
  body { width: 72mm; font: 11px/1.45 "IBM Plex Sans Arabic", Tahoma, sans-serif; color: #000; }
  header { text-align: center; padding-bottom: 2.5mm; border-bottom: 1px dashed #000; }
  header img { max-width: 22mm; max-height: 14mm; object-fit: contain; display: block; margin: 0 auto 1.5mm; }
  header h1 { margin: 0; font-size: 15px; }
  header p { margin: 1mm 0 0; font-size: 12px; font-weight: 700; }
  dl { display: grid; grid-template-columns: auto 1fr; gap: 0.8mm 3mm; margin: 2.5mm 0; }
  dt { color: #333; } dd { margin: 0; font-weight: 600; text-align: end; }
  .big { border-top: 1px dashed #000; border-bottom: 1px dashed #000; padding: 2mm 0; }
  .big dd { font-size: 13px; font-weight: 700; }
  .diff { margin: 2.5mm 0; padding: 1.5mm; border: 2px solid #000; text-align: center; font-size: 14px; font-weight: 700; }
  h2 { margin: 3mm 0 1mm; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 0.8mm 0; border-bottom: 1px dotted #999; }
  td.c { text-align: center; } td.amt { text-align: end; font-weight: 700; white-space: nowrap; }
  .note { margin: 2mm 0; padding: 1.5mm; border: 1px solid #000; font-size: 10.5px; }
  .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; margin-top: 9mm; text-align: center; font-size: 10px; }
  .sign span { display: block; border-top: 1px solid #000; padding-top: 1mm; }
</style></head><body>
<header>
  ${labels.logoUrl ? `<img src="${esc(labels.logoUrl)}" alt="" />` : ""}
  <h1>${esc(labels.platformName)}</h1>
  <p>${esc(labels.title)} · ${esc(labels.no)} ${close.closeNo}</p>
</header>
<dl>
  <dt>${esc(labels.collector)}</dt><dd>${esc(close.collector)}</dd>
  <dt>${esc(labels.period)}</dt><dd>${esc(period)}</dd>
  <dt>${esc(labels.receipts)}</dt><dd>${close.receipts}${close.reversed ? ` (${esc(labels.reversed)} ${close.reversed})` : ""}</dd>
  <dt>${esc(labels.status)}</dt><dd>${esc(labels.statusText)}</dd>
</dl>
<dl class="big">
  <dt>${esc(labels.expected)}</dt><dd>${esc(labels.money(close.expectedMinor))}</dd>
  <dt>${esc(labels.counted)}</dt><dd>${esc(labels.money(close.countedMinor))}</dd>
</dl>
<div class="diff">${esc(labels.diff)}: ${esc(diff)}</div>
${rows ? `<h2>${esc(labels.denominations)}</h2><table>${rows}</table>` : ""}
${close.note ? `<div class="note"><b>${esc(labels.note)}:</b> ${esc(close.note)}</div>` : ""}
<div class="sign"><span>${esc(labels.signCollector)}</span><span>${esc(labels.signReceiver)}</span></div>
</body></html>`;
}
