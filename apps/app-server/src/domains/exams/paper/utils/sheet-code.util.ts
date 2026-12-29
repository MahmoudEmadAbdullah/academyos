export const SHEET_CODE_DATA_BITS = 40;
export const SHEET_CODE_BITS = 48;
export const SHEET_CODE_MAX = 2 ** SHEET_CODE_DATA_BITS - 1;

function crc8(bits: boolean[]): number {
  let crc = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] ? 1 : 0);
    crc ^= byte;
    for (let k = 0; k < 8; k++)
      crc = crc & 0x80 ? ((crc << 1) ^ 0x07) & 0xff : (crc << 1) & 0xff;
  }
  return crc;
}

function toBits(value: number, length: number): boolean[] {
  const bits: boolean[] = [];
  for (let i = length - 1; i >= 0; i--)
    bits.push(Math.floor(value / 2 ** i) % 2 === 1);
  return bits;
}

export function encodeSheetCode(code: number): boolean[] {
  if (!Number.isInteger(code) || code < 1 || code > SHEET_CODE_MAX)
    throw new RangeError(`invalid sheet code ${code}`);
  const data = toBits(code, SHEET_CODE_DATA_BITS);
  return [...data, ...toBits(crc8(data), 8)];
}

export function decodeSheetCode(bits: boolean[]): number | null {
  if (bits.length !== SHEET_CODE_BITS) return null;
  const data = bits.slice(0, SHEET_CODE_DATA_BITS);
  const check = bits
    .slice(SHEET_CODE_DATA_BITS)
    .reduce((value, bit) => value * 2 + (bit ? 1 : 0), 0);
  if (crc8(data) !== check) return null;

  const code = data.reduce((value, bit) => value * 2 + (bit ? 1 : 0), 0);
  return code > 0 ? code : null;
}

export const formatSheetCode = (code: number): string =>
  String(code)
    .padStart(13, '0')
    .replace(/(\d{4})(?=\d)/g, '$1-');
