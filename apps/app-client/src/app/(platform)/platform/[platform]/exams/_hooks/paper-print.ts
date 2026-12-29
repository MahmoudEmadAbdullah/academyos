import { type ExamForm, formLetter } from "./types";
import type { PaperFormLayout, PaperGeometry, PaperSheet } from "./use-paper";

export type SheetLabels = {
  form: (letter: string) => string;
  name: string;
  copy: (copy: number) => string;
  page: (current: number, total: number) => string;
  question: (number: number) => string;
  footer: string;
  booklet: (letter: string) => string;
  answerInBox: (number: number) => string;
  trueFalse: string;
  points: (score: number) => string;
  studentCode: string;
  studentCodeHint: string;
};

const escape = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const mm = (value: number) => `${Math.round(value * 100) / 100}mm`;

const STYLE = `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { font-family: "Segoe UI", Tahoma, "Noto Naskh Arabic", Arial, sans-serif; color: #000; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet { position: relative; width: 210mm; height: 297mm; overflow: hidden; background: #fff; break-after: page; page-break-after: always; }
  .sheet:last-child { break-after: auto; page-break-after: auto; }
  .a { position: absolute; }
  .ink { background: #000; }
  .hdr { text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .title { font-size: 13pt; font-weight: 700; }
  .meta { font-size: 9.5pt; }
  .code { font-family: Consolas, "Courier New", monospace; font-size: 8pt; letter-spacing: 0.4mm; text-align: center; direction: ltr; }
  .num { font-size: 9pt; font-weight: 700; text-align: right; }
  .bub { border: 0.3mm solid #222; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 6.5pt; color: #c4c4c4; }
  .box { border: 0.35mm solid #222; border-radius: 1mm; }
  .lbl { font-size: 9pt; font-weight: 700; text-align: right; }
  .foot { font-size: 7.5pt; color: #444; text-align: center; }
  .booklet { width: 210mm; padding: 16mm 18mm; font-size: 11.5pt; line-height: 1.7; }
  .booklet h1 { font-size: 15pt; margin: 0 0 2mm; }
  .booklet .sub { color: #333; margin: 0 0 6mm; }
  .q { break-inside: avoid; margin: 0 0 5mm; }
  .q b { margin-inline-end: 2mm; }
  .opts { list-style: none; margin: 1.5mm 0 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1mm 6mm; }
  .note { color: #444; font-size: 10pt; }
  .roster { width: 100%; border-collapse: collapse; font-size: 11pt; }
  .roster th, .roster td { border: 0.3mm solid #999; padding: 1.5mm 3mm; text-align: start; }
  .roster tr { break-inside: avoid; }
  .mono { font-family: Consolas, "Courier New", monospace; letter-spacing: 0.6mm; direction: ltr; text-align: center !important; }
  @media screen { body { background: #8a8f98; } .sheet, .booklet { margin: 8mm auto; box-shadow: 0 2px 12px rgba(0,0,0,.25); background: #fff; } }
`;

function documentHtml(title: string, dir: "rtl" | "ltr", body: string): string {
  return `<!doctype html><html lang="${dir === "rtl" ? "ar" : "en"}" dir="${dir}"><head><meta charset="utf-8"><title>${escape(title)}</title><style>${STYLE}</style></head><body>${body}</body></html>`;
}

export function answerSheetsHtml(input: {
  examTitle: string;
  geometry: PaperGeometry;
  forms: PaperFormLayout[];
  sheets: PaperSheet[];
  locale: string;
  labels: SheetLabels;
}): string {
  const { geometry: g, labels } = input;
  const formOf = new Map(input.forms.map((form) => [form.index, form]));
  const half = g.markerSize / 2;
  const content = { left: 22, width: 166 };
  const pages: string[] = [];

  for (const sheet of input.sheets) {
    const form = formOf.get(sheet.formIndex);
    if (!form) continue;
    const letter = formLetter(sheet.formIndex, input.locale);

    sheet.pages.forEach((codePage, pageIndex) => {
      const layout = form.pages[pageIndex];
      const parts: string[] = [];

      for (const marker of g.markers) {
        parts.push(`<div class="a ink" style="left:${mm(marker.x - half)};top:${mm(marker.y - half)};width:${mm(g.markerSize)};height:${mm(g.markerSize)}"></div>`);
      }

      parts.push(`<div class="a hdr title" style="left:${mm(content.left)};top:10.5mm;width:${mm(content.width)};height:7mm">${escape(input.examTitle)}</div>`);
      if (sheet.platformAccount) {
        const meta = [sheet.name ?? "—", labels.form(letter), labels.page(pageIndex + 1, sheet.pages.length)].map(escape).join(" &nbsp;·&nbsp; ");
        parts.push(`<div class="a hdr meta" style="left:${mm(content.left)};top:18.5mm;width:${mm(content.width)};height:6mm">${meta}</div>`);
      } else {
        const box = g.nameBox;
        parts.push(`<div class="a box" style="left:${mm(box.x)};top:${mm(box.y)};width:${mm(box.w)};height:${mm(box.h)}"></div>`);
        parts.push(`<div class="a lbl" style="left:${mm(box.x + 1)};top:${mm(box.y + 0.6)};width:${mm(box.w - 2)};font-size:7pt;color:#777">${escape(labels.name)}</div>`);
        const meta = [labels.copy(sheet.copy ?? 0), labels.form(letter), labels.page(pageIndex + 1, sheet.pages.length)].map(escape).join(" &nbsp;·&nbsp; ");
        parts.push(`<div class="a hdr meta" style="left:${mm(content.left)};top:19.5mm;width:${mm(box.x - content.left - 2)};height:6mm">${meta}</div>`);
      }

      if (sheet.generic && pageIndex === 0 && g.studentCode) parts.push(studentCodeParts(g, labels));

      g.codeCells.forEach((cell, i) => {
        if (codePage.bits[i]) parts.push(`<div class="a ink" style="left:${mm(cell.x)};top:${mm(cell.y)};width:${mm(cell.w)};height:${mm(cell.h)}"></div>`);
      });
      const lastCell = g.codeCells[g.codeCells.length - 1];
      parts.push(`<div class="a code" style="left:${mm(content.left)};top:${mm(lastCell.y + lastCell.h + 1)};width:${mm(content.width)}">${escape(codePage.label)}</div>`);

      for (const row of layout?.bubbles ?? []) {
        parts.push(`<div class="a num" style="left:${mm(row.x - 9)};top:${mm(row.y)};width:8mm;height:${mm(g.bubbleRowHeight)};line-height:${mm(g.bubbleRowHeight)}">${row.number}</div>`);
        for (const choice of row.choices) {
          const d = g.bubbleRadius * 2;
          parts.push(`<div class="a bub" style="left:${mm(choice.cx - g.bubbleRadius)};top:${mm(choice.cy - g.bubbleRadius)};width:${mm(d)};height:${mm(d)}">${escape(choice.label)}</div>`);
        }
      }

      for (const box of layout?.boxes ?? []) {
        parts.push(`<div class="a lbl" style="left:${mm(box.x)};top:${mm(box.y - 5)};width:${mm(box.w)};height:5mm">${escape(labels.question(box.number))}</div>`);
        parts.push(`<div class="a box" style="left:${mm(box.x)};top:${mm(box.y)};width:${mm(box.w)};height:${mm(box.h)}"></div>`);
      }

      parts.push(`<div class="a foot" style="left:${mm(content.left)};top:273.5mm;width:${mm(content.width)}">${escape(labels.footer)}</div>`);
      pages.push(`<section class="sheet">${parts.join("")}</section>`);
    });
  }

  return documentHtml(input.examTitle, input.locale.startsWith("ar") ? "rtl" : "ltr", pages.join(""));
}

function studentCodeParts(g: PaperGeometry, labels: SheetLabels): string {
  const grid = g.studentCode!;
  const parts: string[] = [];
  const area = grid.area;
  parts.push(`<div class="a lbl" style="left:${mm(area.x)};top:${mm(area.y)};width:${mm(area.w)};height:5mm">${escape(labels.studentCode)}</div>`);
  const first = grid.writeBoxes[0];
  const last = grid.writeBoxes[grid.writeBoxes.length - 1];
  parts.push(
    `<div class="a note" style="left:${mm(first.x)};top:${mm(first.y - 5.5)};width:${mm(last.x + last.w - first.x + 30)};font-size:7.5pt">${escape(labels.studentCodeHint)}</div>`,
  );
  grid.writeBoxes.forEach((box, i) => {
    parts.push(`<div class="a box" style="left:${mm(box.x)};top:${mm(box.y)};width:${mm(box.w)};height:${mm(box.h)}"></div>`);
    parts.push(`<div class="a foot" style="left:${mm(box.x)};top:${mm(box.y + box.h + 0.5)};width:${mm(box.w)}">${i + 1}</div>`);
  });
  for (const row of grid.rows) {
    parts.push(`<div class="a num" style="left:${mm(row.x - 5.5)};top:${mm(row.y)};width:5mm;height:6mm;line-height:6mm">${row.number}</div>`);
    for (const choice of row.choices) {
      const d = g.bubbleRadius * 2;
      parts.push(`<div class="a bub" style="left:${mm(choice.cx - g.bubbleRadius)};top:${mm(choice.cy - g.bubbleRadius)};width:${mm(d)};height:${mm(d)}">${choice.label}</div>`);
    }
  }
  return parts.join("");
}

export function studentCodesHtml(input: {
  examTitle: string;
  rows: { name: string | null; studentCode: string }[];
  locale: string;
  labels: { title: string; name: string; code: string; unnamed: string };
}): string {
  const { labels } = input;
  const body = input.rows
    .map((row, i) => `<tr><td>${i + 1}</td><td>${escape(row.name ?? labels.unnamed)}</td><td class="mono">${escape(row.studentCode)}</td></tr>`)
    .join("");
  const html = `<section class="booklet"><h1>${escape(input.examTitle)}</h1><p class="sub">${escape(labels.title)}</p>
    <table class="roster"><thead><tr><th>#</th><th>${escape(labels.name)}</th><th>${escape(labels.code)}</th></tr></thead><tbody>${body}</tbody></table></section>`;
  return documentHtml(`${input.examTitle} — ${labels.title}`, input.locale.startsWith("ar") ? "rtl" : "ltr", html);
}

export function bookletHtml(input: { examTitle: string; instructions: string | null; form: ExamForm; locale: string; labels: SheetLabels }): string {
  const { form, labels } = input;
  const letter = formLetter(form.index, input.locale);
  const optionLetters = input.locale.startsWith("ar") ? ["أ", "ب", "ج", "د", "هـ", "و"] : ["A", "B", "C", "D", "E", "F"];

  const questions = form.questions
    .map((question, i) => {
      const number = i + 1;
      const head = `<p class="q"><b>${number})</b>${escape(question.text).replace(/\n/g, "<br>")} <span class="note">(${escape(labels.points(question.score))})</span>`;
      if (question.type === "MCQ") {
        const options = question.options.map((option, k) => `<li><b>${optionLetters[k] ?? k + 1})</b> ${escape(option.text)}</li>`).join("");
        return `${head}<ul class="opts">${options}</ul></p>`;
      }
      if (question.type === "TRUE_FALSE") return `${head}<br><span class="note">${escape(labels.trueFalse)}</span></p>`;
      return `${head}<br><span class="note">${escape(labels.answerInBox(number))}</span></p>`;
    })
    .join("");

  const body = `<section class="booklet"><h1>${escape(input.examTitle)}</h1><p class="sub">${escape(labels.booklet(letter))}${
    input.instructions ? `<br>${escape(input.instructions)}` : ""
  }</p>${questions}</section>`;
  return documentHtml(`${input.examTitle} — ${letter}`, input.locale.startsWith("ar") ? "rtl" : "ltr", body);
}

export function printHtml(html: string): Promise<void> {
  document.querySelectorAll("iframe[data-paper-print]").forEach((frame) => frame.remove());
  const frame = document.createElement("iframe");
  frame.setAttribute("data-paper-print", "");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  Object.assign(frame.style, { position: "fixed", insetInlineEnd: "0", bottom: "0", width: "0", height: "0", border: "0", opacity: "0", pointerEvents: "none" });
  document.body.appendChild(frame);

  const view = frame.contentWindow;
  if (!view) {
    frame.remove();
    return Promise.resolve();
  }
  view.document.open();
  view.document.write(html);
  view.document.close();
  view.addEventListener("afterprint", () => setTimeout(() => frame.remove(), 500), { once: true });

  return view.document.fonts.ready.then(() => {
    view.focus();
    view.print();
  });
}
