import { arabicToEnglishNumbers } from 'src/shared/utils/phone.util';

export const LEAK_MIN_DIGITS = 4;
export const LEAK_FUZZY_MIN_DIGITS = 8;

export type LeakMatch = 'exact' | 'partial' | 'fuzzy';

export const leakDigits = (raw: string): string =>
  arabicToEnglishNumbers(raw ?? '')
    .replace(/\D/g, '')
    .replace(/^0+/, '');

export function matchLeakDigits(digits: string, phone: string | null | undefined): LeakMatch | null {
  const target = (phone ?? '').replace(/\D/g, '');
  if (digits.length < LEAK_MIN_DIGITS || !target) return null;

  if (target.endsWith(digits)) return 'exact';
  if (target.includes(digits)) return 'partial';
  if (digits.length < LEAK_FUZZY_MIN_DIGITS) return null;

  for (let start = 0; start + digits.length <= target.length; start++) {
    let wrong = 0;
    for (let index = 0; index < digits.length && wrong <= 1; index++) {
      if (target[start + index] !== digits[index]) wrong += 1;
    }
    if (wrong === 1) return 'fuzzy';
  }
  return null;
}

const ORDER: Record<LeakMatch, number> = { exact: 0, partial: 1, fuzzy: 2 };
export const byMatchStrength = (a: LeakMatch, b: LeakMatch): number => ORDER[a] - ORDER[b];
