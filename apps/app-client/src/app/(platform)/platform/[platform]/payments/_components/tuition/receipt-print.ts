import type { TuitionPayment } from "../../_hooks/use-tuition";

export type ReceiptLabels = {
  locale: string;
  platformName: string;
  logoUrl: string | null;
  title: string;
  receiptNo: string;
  date: string;
  student: string;
  code: string;
  total: string;
  collectedBy: string;
  reversed: string;
  thanks: string;
  money: (minor: number) => string;
  period: (line: TuitionPayment["lines"][number]) => string;
};

const esc = (value: string) => value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

export function receiptDocument(payment: TuitionPayment, student: { name: string; code: string | null }, labels: ReceiptLabels): string {
  const date = new Intl.DateTimeFormat(labels.locale === "en" ? "en-GB" : "ar-EG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(payment.createdAt));
  const lines = payment.lines
    .map(
      (line) => `<tr><td><b>${esc(line.label)}</b><small>${esc(labels.period(line))}</small></td><td class="amt">${esc(labels.money(line.amountMinor))}</td></tr>`,
    )
    .join("");
  return `<!doctype html>
<html lang="${labels.locale}" dir="${labels.locale === "en" ? "ltr" : "rtl"}"><head><meta charset="utf-8" /><title>${esc(labels.title)} ${payment.receiptNo}</title>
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
  table { width: 100%; border-collapse: collapse; border-top: 1px dashed #000; border-bottom: 1px dashed #000; }
  td { padding: 1.5mm 0; vertical-align: top; border-bottom: 1px dotted #999; }
  tr:last-child td { border-bottom: 0; }
  td small { display: block; color: #333; font-size: 10px; }
  td.amt { text-align: end; white-space: nowrap; font-weight: 700; padding-inline-start: 2mm; }
  .total { display: flex; justify-content: space-between; margin-top: 2.5mm; font-size: 14px; font-weight: 700; }
  .void { margin: 3mm 0; padding: 1.5mm; border: 2px solid #000; text-align: center; font-size: 16px; font-weight: 700; letter-spacing: 1px; }
  footer { margin-top: 3mm; text-align: center; font-size: 10px; color: #333; }
</style></head><body>
<header>
  ${labels.logoUrl ? `<img src="${esc(labels.logoUrl)}" alt="" />` : ""}
  <h1>${esc(labels.platformName)}</h1>
  <p>${esc(labels.title)} · ${esc(labels.receiptNo)} ${payment.receiptNo}</p>
</header>
${payment.reversedAt ? `<div class="void">${esc(labels.reversed)}</div>` : ""}
<dl>
  <dt>${esc(labels.date)}</dt><dd>${esc(date)}</dd>
  <dt>${esc(labels.student)}</dt><dd>${esc(student.name)}</dd>
  ${student.code ? `<dt>${esc(labels.code)}</dt><dd dir="ltr">${esc(student.code)}</dd>` : ""}
</dl>
<table>${lines}</table>
<div class="total"><span>${esc(labels.total)}</span><span>${esc(labels.money(payment.amountMinor))}</span></div>
<footer>
  ${payment.collectedBy ? `<div>${esc(labels.collectedBy)}: ${esc(payment.collectedBy)}</div>` : ""}
  <div>${esc(labels.thanks)}</div>
</footer>
</body></html>`;
}
