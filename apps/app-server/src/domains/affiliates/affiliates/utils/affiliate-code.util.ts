import { randomInt } from 'crypto';
import { AFFILIATE_GENERATED_ALPHABET, AFFILIATE_GENERATED_LENGTH, AFFILIATE_RESERVED_CODES, AFFILIATE_RESERVED_FRAGMENTS } from 'src/shared/constants';
import { AFFILIATE_CODE_PATTERN } from '@academyos/constants';

const DIGITS: Record<string, string> = Object.fromEntries(
  [...'٠١٢٣٤٥٦٧٨٩'].map((d, i) => [d, String(i)]).concat([...'۰۱۲۳۴۵۶۷۸۹'].map((d, i) => [d, String(i)])),
);

export function normalizeAffiliateCode(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const code = raw
    .trim()
    .replace(/[\s\-_]/g, '')
    .replace(/[٠-٩۰-۹]/g, (d) => DIGITS[d] ?? d)
    .toUpperCase();
  return AFFILIATE_CODE_PATTERN.test(code) ? code : null;
}

export function isReservedAffiliateCode(code: string): boolean {
  if ((AFFILIATE_RESERVED_CODES as readonly string[]).includes(code)) return true;
  return AFFILIATE_RESERVED_FRAGMENTS.some((fragment) => code.includes(fragment));
}

export function generateAffiliateCode(): string {
  let code = '';
  for (let i = 0; i < AFFILIATE_GENERATED_LENGTH; i++) code += AFFILIATE_GENERATED_ALPHABET[randomInt(AFFILIATE_GENERATED_ALPHABET.length)];
  return code;
}
