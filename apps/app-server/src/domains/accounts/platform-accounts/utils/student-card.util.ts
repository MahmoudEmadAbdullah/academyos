import { createHmac, timingSafeEqual } from 'node:crypto';
import { STUDENT_CARD } from 'src/shared/constants';

const sig = (platformId: string, code: string, version: number, secret: string): string => {
  const digest = createHmac('sha256', `student-card:${secret}`).update(`${platformId}:${code}:${version}`).digest();
  return (digest.readBigUInt64BE(0) % 10n ** BigInt(STUDENT_CARD.sigDigits)).toString().padStart(STUDENT_CARD.sigDigits, '0');
};

export function normalizeCardInput(raw: string): string {
  return raw
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s\-–_.]/g, '');
}

export function signStudentCard(platformId: string, code: string, version: number, secret: string): string {
  return `${code}${String(version).padStart(STUDENT_CARD.versionDigits, '0')}${sig(platformId, code, version, secret)}`;
}

export function readStudentCard(raw: string): { code: string; version: number; sig: string } | null {
  const value = normalizeCardInput(raw);
  const tail = STUDENT_CARD.sigDigits + STUDENT_CARD.versionDigits;
  if (!/^\d+$/.test(value) || value.length < tail + 4 || value.length > tail + 10) return null;
  return {
    code: value.slice(0, value.length - tail),
    version: Number(value.slice(value.length - tail, value.length - STUDENT_CARD.sigDigits)),
    sig: value.slice(value.length - STUDENT_CARD.sigDigits),
  };
}

export function verifyStudentCardSig(platformId: string, card: { code: string; version: number; sig: string }, secret: string): boolean {
  const expected = Buffer.from(sig(platformId, card.code, card.version, secret));
  const given = Buffer.from(card.sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function studentCardSecret(): string {
  const value = process.env.STUDENT_CARD_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('STUDENT_CARD_SECRET/JWT_SECRET is not configured');
  return value;
}
