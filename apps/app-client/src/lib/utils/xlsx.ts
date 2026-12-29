export type XAlign = "left" | "center" | "right" | "general";

export type XStyle = {
  bold?: boolean;
  italic?: boolean;
  size?: number;
  color?: string;
  fill?: string;
  hatch?: boolean;
  border?: "thin" | "none";
  bottom?: string;
  edge?: string;
  h?: XAlign;
  v?: "top" | "center" | "bottom";
  wrap?: boolean;
  numFmt?: string;
  indent?: number;
};

export type XValue = string | number | null | undefined;
export type XCell = XValue | { v: XValue; s?: XStyle };
export type XRow = { cells: XCell[]; height?: number; style?: XStyle };

export type XSheet = {
  name: string;
  rtl?: boolean;
  rows: XRow[];
  cols?: number[];
  merges?: [number, number, number, number][];
  freeze?: { rows: number; cols: number };
  filter?: { row: number; from: number; to: number; last: number };
  landscape?: boolean;
  printTitles?: [number, number];
  footer?: string;
  dataBars?: { from: number; to: number; col: number; color: string }[];
};

const esc = (value: string) =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]!);

export function columnName(index: number): string {
  let name = "";
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  return name;
}
const ref = (row: number, col: number) => `${columnName(col)}${row + 1}`;
const absRef = (row: number, col: number) => `$${columnName(col)}$${row + 1}`;

export function sheetName(raw: string, taken: Set<string>): string {
  const base = raw.replace(/[[\]:*?/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31) || "Sheet";
  let name = base;
  for (let n = 2; taken.has(name.toLowerCase()); n += 1) name = `${base.slice(0, 31 - String(n).length - 1)} ${n}`;
  taken.add(name.toLowerCase());
  return name;
}

class Styles {
  private fonts = ['<font><sz val="11"/><name val="Arial"/><family val="2"/></font>'];
  private fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  private borders = ["<border><left/><right/><top/><bottom/><diagonal/></border>"];
  private numFmts: string[] = [];
  private xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  private index = new Map<string, number>();

  private add(list: string[], xml: string): number {
    const at = list.indexOf(xml);
    if (at >= 0) return at;
    list.push(xml);
    return list.length - 1;
  }

  id(style: XStyle | undefined): number {
    if (!style) return 0;
    const key = JSON.stringify(style);
    const known = this.index.get(key);
    if (known !== undefined) return known;

    const font = this.add(
      this.fonts,
      `<font>${style.bold ? "<b/>" : ""}${style.italic ? "<i/>" : ""}<sz val="${style.size ?? 11}"/>${style.color ? `<color rgb="FF${style.color}"/>` : ""}<name val="Arial"/><family val="2"/></font>`,
    );
    const fill = style.hatch
      ? this.add(this.fills, `<fill><patternFill patternType="lightUp"><fgColor rgb="FFC9CFDB"/><bgColor rgb="FF${style.fill ?? "FFFFFF"}"/></patternFill></fill>`)
      : style.fill
        ? this.add(this.fills, `<fill><patternFill patternType="solid"><fgColor rgb="FF${style.fill}"/><bgColor indexed="64"/></patternFill></fill>`)
        : 0;
    const line = style.border === "none" ? "" : '<color rgb="FFD9DEEA"/>';
    const side = (name: string, color?: string, thick = false) =>
      color ? `<${name} style="${thick ? "medium" : "thin"}"><color rgb="FF${color}"/></${name}>` : style.border === "none" ? `<${name}/>` : `<${name} style="thin">${line}</${name}>`;
    const border = this.add(
      this.borders,
      `<border>${side("left", style.edge, true)}${side("right")}${side("top")}${side("bottom", style.bottom, true)}<diagonal/></border>`,
    );
    let numFmt = 0;
    if (style.numFmt === "0%") numFmt = 9;
    else if (style.numFmt) {
      const at = this.numFmts.indexOf(style.numFmt);
      numFmt = 164 + (at >= 0 ? at : this.numFmts.push(style.numFmt) - 1);
    }
    const align =
      style.h || style.v || style.wrap || style.indent
        ? `<alignment${style.h ? ` horizontal="${style.h}"` : ""} vertical="${style.v ?? "center"}"${style.wrap ? ' wrapText="1"' : ""}${style.indent ? ` indent="${style.indent}"` : ""}/>`
        : '<alignment vertical="center"/>';
    const xf = `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${numFmt ? ' applyNumberFormat="1"' : ""}>${align}</xf>`;
    this.xfs.push(xf);
    const id = this.xfs.length - 1;
    this.index.set(key, id);
    return id;
  }

  xml(): string {
    const formats = this.numFmts.length
      ? `<numFmts count="${this.numFmts.length}">${this.numFmts.map((code, at) => `<numFmt numFmtId="${164 + at}" formatCode="${esc(code)}"/>`).join("")}</numFmts>`
      : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${formats}<fonts count="${this.fonts.length}">${this.fonts.join("")}</fonts><fills count="${this.fills.length}">${this.fills.join("")}</fills><borders count="${this.borders.length}">${this.borders.join("")}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${this.xfs.length}">${this.xfs.join("")}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

function sheetXml(sheet: XSheet, styles: Styles): string {
  const width = Math.max(1, ...sheet.rows.map((row) => row.cells.length), sheet.cols?.length ?? 0);
  const rows = sheet.rows
    .map((row, r) => {
      const cells = row.cells
        .map((cell, c) => {
          const value = cell !== null && typeof cell === "object" ? cell.v : cell;
          const style = styles.id((cell !== null && typeof cell === "object" ? cell.s : undefined) ?? row.style);
          const s = style ? ` s="${style}"` : "";
          if (value === null || value === undefined || value === "") return style ? `<c r="${ref(r, c)}"${s}/>` : "";
          if (typeof value === "number" && Number.isFinite(value)) return `<c r="${ref(r, c)}"${s}><v>${value}</v></c>`;
          return `<c r="${ref(r, c)}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(String(value))}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}"${row.height ? ` ht="${row.height}" customHeight="1"` : ""}>${cells}</row>`;
    })
    .join("");

  const freeze = sheet.freeze && (sheet.freeze.rows || sheet.freeze.cols) ? sheet.freeze : null;
  const pane = freeze
    ? (() => {
        const active = freeze.rows && freeze.cols ? "bottomRight" : freeze.rows ? "bottomLeft" : "topRight";
        return `<pane${freeze.cols ? ` xSplit="${freeze.cols}"` : ""}${freeze.rows ? ` ySplit="${freeze.rows}"` : ""} topLeftCell="${ref(freeze.rows, freeze.cols)}" activePane="${active}" state="frozen"/><selection pane="${active}" activeCell="${ref(freeze.rows, freeze.cols)}" sqref="${ref(freeze.rows, freeze.cols)}"/>`;
      })()
    : "";
  const cols = sheet.cols?.length
    ? `<cols>${sheet.cols.map((w, at) => `<col min="${at + 1}" max="${at + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
    : "";
  const filter = sheet.filter ? `<autoFilter ref="${ref(sheet.filter.row, sheet.filter.from)}:${ref(sheet.filter.last, sheet.filter.to)}"/>` : "";
  const bars = (sheet.dataBars ?? [])
    .filter((bar) => bar.to >= bar.from)
    .map(
      (bar, at) =>
        `<conditionalFormatting sqref="${ref(bar.from, bar.col)}:${ref(bar.to, bar.col)}"><cfRule type="dataBar" priority="${at + 1}"><dataBar><cfvo type="min"/><cfvo type="max"/><color rgb="FF${bar.color}"/></dataBar></cfRule></conditionalFormatting>`,
    )
    .join("");
  const merges = sheet.merges?.length
    ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map(([r1, c1, r2, c2]) => `<mergeCell ref="${ref(r1, c1)}:${ref(r2, c2)}"/>`).join("")}</mergeCells>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr${sheet.filter ? ' filterMode="0"' : ""}><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${ref(Math.max(0, sheet.rows.length - 1), width - 1)}"/><sheetViews><sheetView${sheet.rtl ? ' rightToLeft="1"' : ""} showGridLines="0" workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>${cols}<sheetData>${rows}</sheetData>${filter}${merges}${bars}<printOptions horizontalCentered="1"/><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.5" header="0.2" footer="0.25"/><pageSetup paperSize="9" orientation="${sheet.landscape ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="0"/>${
    sheet.footer ? `<headerFooter><oddFooter>${esc(sheet.footer)}</oddFooter></headerFooter>` : ""
  }</worksheet>`;
}

function workbookXml(sheets: XSheet[]): string {
  const quote = (name: string) => `'${name.replace(/'/g, "''")}'`;
  const names = sheets
    .flatMap((sheet, at) => [
      sheet.filter
        ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${at}" hidden="1">${quote(sheet.name)}!${absRef(sheet.filter.row, sheet.filter.from)}:${absRef(sheet.filter.last, sheet.filter.to)}</definedName>`
        : "",
      sheet.printTitles ? `<definedName name="_xlnm.Print_Titles" localSheetId="${at}">${quote(sheet.name)}!$${sheet.printTitles[0] + 1}:$${sheet.printTitles[1] + 1}</definedName>` : "",
    ])
    .filter(Boolean)
    .join("");
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets
    .map((sheet, at) => `<sheet name="${esc(sheet.name)}" sheetId="${at + 1}" r:id="rId${at + 1}"/>`)
    .join("")}</sheets>${names ? `<definedNames>${names}</definedNames>` : ""}</workbook>`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

async function deflate(data: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new Blob([data as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw" as CompressionFormat));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function zip(files: { name: string; text: string }[]): Promise<Blob> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const time = 0;
  const date = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const raw = encoder.encode(file.text);
    const packed = await deflate(raw);
    const body = packed ?? raw;
    const method = packed ? 8 : 0;
    const crc = crc32(raw);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, method, true);
    local.setUint16(10, time, true);
    local.setUint16(12, date, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, body.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, body);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, method, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, date, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, body.length, true);
    entry.setUint32(24, raw.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);
    central.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + body.length;
  }

  const size = central.reduce((sum, part) => sum + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)] as BlobPart[], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

export async function buildXlsx(sheets: XSheet[], meta: { title?: string; creator?: string } = {}): Promise<Blob> {
  const styles = new Styles();
  const worksheets = sheets.map((sheet) => sheetXml(sheet, styles));
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  return zip([
    {
      name: "[Content_Types].xml",
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets
        .map((_, at) => `<Override PartName="/xl/worksheets/sheet${at + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
        .join("")}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    },
    {
      name: "docProps/core.xml",
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(meta.title ?? "")}</dc:title><dc:creator>${esc(meta.creator ?? "AcademyOS")}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created></cp:coreProperties>`,
    },
    { name: "xl/workbook.xml", text: workbookXml(sheets) },
    {
      name: "xl/_rels/workbook.xml.rels",
      text: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets
        .map((_, at) => `<Relationship Id="rId${at + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${at + 1}.xml"/>`)
        .join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    },
    { name: "xl/styles.xml", text: styles.xml() },
    ...worksheets.map((text, at) => ({ name: `xl/worksheets/sheet${at + 1}.xml`, text })),
  ]);
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function hexOf(color: string, fallback = "2346D8"): string {
  if (typeof document === "undefined") return fallback;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return fallback;
  ctx.fillStyle = `#${fallback}`;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b].map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function tint(hex: string, amount: number): string {
  const mix = (at: number) => Math.round(parseInt(hex.slice(at, at + 2), 16) * (1 - amount) + 255 * amount);
  return [mix(0), mix(2), mix(4)].map((value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();
}
