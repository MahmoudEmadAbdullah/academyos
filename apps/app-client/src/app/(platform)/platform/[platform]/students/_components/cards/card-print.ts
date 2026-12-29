import { groupCardToken, type StudentCard } from "../../_hooks/use-student-cards";

export type CardLabels = {
  locale: string;
  platformName: string;
  logoUrl: string | null;
  primary: string;
  title: string;
  code: string;
  replacement: (version: number) => string;
  more: (count: number) => string;
};

export type CardSheet = "a4" | "cr80";

const esc = (value: string) => value.replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

export function cardStyles(scope = ""): string {
  const s = (rule: string) => rule.split("\n").map((line) => (line.trim().startsWith(".ec") ? `${scope} ${line.trim()}` : line)).join("\n");
  return s(`
.ec { position: relative; width: 85.6mm; height: 54mm; overflow: hidden; border-radius: 3.2mm; background: #fff; color: #141a2e;
  font-family: "IBM Plex Sans Arabic", Tahoma, sans-serif; box-shadow: inset 0 0 0 0.25mm #e3e7f0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.ec * { box-sizing: border-box; }
.ec__glow { position: absolute; inset-inline-start: -16mm; top: -22mm; width: 58mm; height: 58mm; border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--ec-p) 18%, transparent) 0%, transparent 70%); }
.ec__body { position: absolute; inset: 0 0 4.2mm 0; display: grid; grid-template-columns: minmax(0, 1fr) 28mm; gap: 3mm; padding: 3.6mm 3.8mm 2.4mm; }
.ec__main { min-width: 0; display: flex; flex-direction: column; }
.ec__brand { display: flex; align-items: center; gap: 1.8mm; min-width: 0; }
.ec__logo { width: 7mm; height: 7mm; border-radius: 1.6mm; object-fit: contain; background: #fff; flex: none; }
.ec__mono { width: 7mm; height: 7mm; border-radius: 1.6mm; flex: none; display: grid; place-items: center; color: #fff; font-weight: 700; font-size: 3.4mm;
  background: linear-gradient(135deg, var(--ec-p), color-mix(in srgb, var(--ec-p) 55%, #141a2e)); }
.ec__org { min-width: 0; line-height: 1.15; }
.ec__org b { display: block; font-size: 2.9mm; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ec__org small { display: block; font-size: 2mm; font-weight: 600; letter-spacing: 0.2mm; color: var(--ec-p); }
.ec__name { margin: 3.2mm 0 0; font-size: 4.3mm; line-height: 1.25; font-weight: 700; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ec__label { margin-top: auto; font-size: 1.9mm; color: #667089; }
.ec__code { font-size: 6mm; line-height: 1.1; font-weight: 700; letter-spacing: 0.7mm; color: var(--ec-p); font-variant-numeric: tabular-nums; direction: ltr; align-self: flex-start; }
.ec__groups { display: flex; flex-wrap: nowrap; gap: 1mm; margin-top: 1.4mm; overflow: hidden; }
.ec__chip { flex: none; max-width: 24mm; padding: 0.35mm 1.6mm; border-radius: 9mm; font-size: 1.9mm; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  background: color-mix(in srgb, var(--ec-p) 10%, #fff); color: color-mix(in srgb, var(--ec-p) 75%, #141a2e); }
.ec__qrbox { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.2mm; }
.ec__qr { width: 26mm; height: 26mm; padding: 2.2mm; border-radius: 2.2mm; background: #fff; box-shadow: 0 0 0 0.25mm #e3e7f0; }
.ec__qr svg { display: block; width: 100%; height: 100%; }
.ec__token { font: 600 1.6mm/1 ui-monospace, "SFMono-Regular", Consolas, monospace; letter-spacing: 0.15mm; color: #667089; direction: ltr; white-space: nowrap; }
.ec__strip { position: absolute; inset: auto 0 0 0; height: 4.2mm; display: flex; align-items: center; justify-content: flex-end; padding: 0 3.8mm;
  background: linear-gradient(90deg, var(--ec-p), color-mix(in srgb, var(--ec-p) 60%, #141a2e)); color: #fff; font-size: 1.9mm; font-weight: 600; }
`);
}

export function cardMarkup(card: StudentCard, labels: CardLabels): string {
  const groups = card.groups.slice(0, 2);
  const extra = card.groups.length - groups.length;
  const brand = labels.logoUrl
    ? `<img class="ec__logo" src="${esc(labels.logoUrl)}" alt="" />`
    : `<span class="ec__mono">${esc(Array.from(labels.platformName.trim())[0] ?? "E")}</span>`;
  return `<div class="ec" style="--ec-p:${esc(labels.primary)}">
  <span class="ec__glow"></span>
  <div class="ec__body">
    <div class="ec__main">
      <div class="ec__brand">${brand}<div class="ec__org"><b>${esc(labels.platformName)}</b><small>${esc(labels.title)}</small></div></div>
      <p class="ec__name">${esc(card.name)}</p>
      <span class="ec__label">${esc(labels.code)}</span>
      <span class="ec__code">${esc(card.code)}</span>
      ${groups.length ? `<div class="ec__groups">${groups.map((group) => `<span class="ec__chip">${esc(group.name)}</span>`).join("")}${extra > 0 ? `<span class="ec__chip" dir="ltr">${esc(labels.more(extra))}</span>` : ""}</div>` : ""}
    </div>
    <div class="ec__qrbox"><div class="ec__qr">${card.svg}</div><span class="ec__token">${esc(groupCardToken(card.token, card.code))}</span></div>
  </div>
  <div class="ec__strip">${card.version > 0 ? esc(labels.replacement(card.version)) : ""}</div>
</div>`;
}

export function cardsDocument(cards: StudentCard[], labels: CardLabels, sheet: CardSheet): string {
  const dir = labels.locale === "en" ? "ltr" : "rtl";
  const faces = cards.map((card) => `<div class="cell">${cardMarkup(card, labels)}</div>`);
  const pages: string[] = [];
  const perPage = sheet === "a4" ? 10 : 1;
  for (let index = 0; index < faces.length; index += perPage) pages.push(`<section class="page">${faces.slice(index, index + perPage).join("")}</section>`);
  return `<!doctype html>
<html lang="${labels.locale}" dir="${dir}"><head><meta charset="utf-8" /><title>${esc(labels.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet" />
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; background: #fff; }
  ${
    sheet === "a4"
      ? `@page { size: A4 portrait; margin: 0; }
  .page { width: 210mm; height: 297mm; padding: 11.5mm 0; display: grid; grid-template-columns: repeat(2, 85.6mm); grid-auto-rows: 54mm;
    gap: 3mm 8mm; justify-content: center; align-content: start; page-break-after: always; break-after: page; }
  .cell { position: relative; }
  .cell::before, .cell::after { content: ""; position: absolute; inset: -1.6mm; pointer-events: none;
    background:
      linear-gradient(#b8bfcf, #b8bfcf) top left / 2.4mm 0.2mm, linear-gradient(#b8bfcf, #b8bfcf) top left / 0.2mm 2.4mm,
      linear-gradient(#b8bfcf, #b8bfcf) top right / 2.4mm 0.2mm, linear-gradient(#b8bfcf, #b8bfcf) top right / 0.2mm 2.4mm,
      linear-gradient(#b8bfcf, #b8bfcf) bottom left / 2.4mm 0.2mm, linear-gradient(#b8bfcf, #b8bfcf) bottom left / 0.2mm 2.4mm,
      linear-gradient(#b8bfcf, #b8bfcf) bottom right / 2.4mm 0.2mm, linear-gradient(#b8bfcf, #b8bfcf) bottom right / 0.2mm 2.4mm;
    background-repeat: no-repeat; }
  .cell::after { display: none; }`
      : `@page { size: 85.6mm 54mm; margin: 0; }
  .page { width: 85.6mm; height: 54mm; page-break-after: always; break-after: page; }
  .page .ec { border-radius: 0; box-shadow: none; }`
  }
  .page:last-child { page-break-after: auto; break-after: auto; }
  ${cardStyles()}
</style></head><body>${pages.join("")}</body></html>`;
}
