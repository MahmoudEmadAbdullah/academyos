import type { CellValue, Workbook } from 'exceljs';
import { QUESTION_IMPORT_MAX_ROWS } from 'src/shared/constants';
import { ImportRow } from './parse-import-row.util';
import {
  HEADER_LOOKUP,
  REQUIRED_HEADERS,
  SHEET_OPTIONS,
  SheetColumn,
  headerKey,
} from './question-sheet.columns';

export type SheetProblem =
  | { code: 'EMPTY' }
  | { code: 'MISSING_COLUMNS'; columns: string[] }
  | { code: 'TOO_MANY_ROWS'; rows: number };

export const sheetProblemMessage = (problem: SheetProblem): string => {
  if (problem.code === 'MISSING_COLUMNS') {
    return `تنقص الملف أعمدة مطلوبة: ${problem.columns.join('، ')}. يُرجى تحميل القالب ونقل بياناتك إليه.`;
  }
  if (problem.code === 'TOO_MANY_ROWS') {
    return `يحتوي الملف على ${problem.rows} سؤال، والحدّ الأقصى في المرّة الواحدة ${QUESTION_IMPORT_MAX_ROWS}.`;
  }
  return 'الملف لا يحتوي على أسئلة. اكتب الأسئلة في الورقة الأولى تحت صف العناوين.';
};

export function cellText(value: CellValue): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value !== 'object') return String(value).trim();

  if ('result' in value) return cellText(value.result);
  if ('richText' in value)
    return value.richText
      .map((part) => part.text)
      .join('')
      .trim();
  if ('text' in value) return String(value.text ?? '').trim();
  if ('error' in value) return '';
  return String(value).trim();
}

export function parseQuestionSheet(
  workbook: Workbook,
): { rows: ImportRow[] } | { problem: SheetProblem } {
  const sheet = workbook.worksheets[0];
  if (!sheet || sheet.rowCount < 2) return { problem: { code: 'EMPTY' } };

  const columnAt = new Map<number, SheetColumn>();
  sheet.getRow(1).eachCell((cell, number) => {
    const column = HEADER_LOOKUP.get(headerKey(cellText(cell.value)));
    if (column && ![...columnAt.values()].includes(column))
      columnAt.set(number, column);
  });

  const present = new Set(columnAt.values());
  const missing = REQUIRED_HEADERS.filter((column) => !present.has(column));
  if (missing.length)
    return {
      problem: {
        code: 'MISSING_COLUMNS',
        columns: missing.map((column) => column.headerAr),
      },
    };

  const rows: ImportRow[] = [];
  for (let number = 2; number <= sheet.rowCount; number++) {
    const sheetRow = sheet.getRow(number);
    const row: ImportRow = {
      row: number,
      options: Array.from({ length: SHEET_OPTIONS }, () => ''),
    };
    let filled = false;

    for (const [at, column] of columnAt) {
      const text = cellText(sheetRow.getCell(at).value);
      if (!text) continue;
      filled = true;

      if (column.key.startsWith('option:'))
        row.options![Number(column.key.slice(7))] = text;
      else
        row[column.key as Exclude<SheetColumn['key'], `option:${number}`>] =
          text;
    }

    if (!filled) continue;
    if (rows.length >= QUESTION_IMPORT_MAX_ROWS) {
      return {
        problem: { code: 'TOO_MANY_ROWS', rows: sheet.actualRowCount - 1 },
      };
    }
    rows.push(row);
  }

  return rows.length ? { rows } : { problem: { code: 'EMPTY' } };
}
