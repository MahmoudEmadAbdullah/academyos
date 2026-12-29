import { PaperMarkStatus } from '@academyos/enums';

export const STUDENT_CODE_LENGTH = 6;
const SEQ_DIGITS = STUDENT_CODE_LENGTH - 1;
export const STUDENT_CODE_SEQ_MAX = 10 ** SEQ_DIGITS - 1;

const DAMM = [
  [0, 3, 1, 7, 5, 9, 8, 6, 4, 2],
  [7, 0, 9, 2, 1, 5, 4, 8, 6, 3],
  [4, 2, 0, 6, 8, 7, 1, 3, 5, 9],
  [1, 7, 5, 0, 9, 8, 3, 4, 2, 6],
  [6, 1, 2, 3, 0, 4, 5, 9, 7, 8],
  [3, 6, 7, 4, 2, 0, 9, 5, 8, 1],
  [5, 8, 6, 9, 7, 2, 0, 1, 3, 4],
  [8, 9, 4, 5, 3, 6, 2, 0, 1, 7],
  [9, 4, 3, 8, 6, 1, 7, 2, 0, 5],
  [2, 5, 8, 1, 4, 3, 6, 7, 9, 0],
];

const dammOf = (digits: string): number =>
  [...digits].reduce((interim, digit) => DAMM[interim][Number(digit)], 0);

export function makeStudentCode(seq: number): string {
  if (!Number.isInteger(seq) || seq < 1 || seq > STUDENT_CODE_SEQ_MAX)
    throw new RangeError(`student code seq out of range: ${seq}`);
  const body = String(seq).padStart(SEQ_DIGITS, '0');
  return `${body}${dammOf(body)}`;
}

export function isStudentCode(code: string): boolean {
  return (
    new RegExp(`^\\d{${STUDENT_CODE_LENGTH}}$`).test(code) &&
    dammOf(code) === 0 &&
    code.slice(0, SEQ_DIGITS) !== '0'.repeat(SEQ_DIGITS)
  );
}

export function studentCodeSeq(code: string): number {
  return Number(code.slice(0, SEQ_DIGITS));
}

export interface StudentCodeRead {
  code: string | null;
  raw: string;
  invalid: boolean;
}

export function readStudentCode(
  rows: Array<{ status: PaperMarkStatus; value: string | null }>,
): StudentCodeRead {
  const raw = rows
    .map((row) =>
      row.status === PaperMarkStatus.OK && row.value !== null ? row.value : '?',
    )
    .join('');
  if (rows.length !== STUDENT_CODE_LENGTH || raw.includes('?'))
    return { code: null, raw, invalid: false };
  return isStudentCode(raw)
    ? { code: raw, raw, invalid: false }
    : { code: null, raw, invalid: true };
}
