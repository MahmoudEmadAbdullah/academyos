import { createHmac, timingSafeEqual } from 'node:crypto';

export const guardianSecret = (): string => {
  const value = process.env.GUARDIAN_LINK_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('GUARDIAN_LINK_SECRET / JWT_SECRET is not set');
  return value;
};

const MAC_LENGTH = 22;
const mac = (accountId: string, secret: string) => createHmac('sha256', `guardian-opt-out:${secret}`).update(accountId).digest('base64url').slice(0, MAC_LENGTH);

export const signGuardianToken = (accountId: string, secret: string): string => `${accountId}.${mac(accountId, secret)}`;

export function verifyGuardianToken(token: string, secret: string): string | null {
  const match = /^([a-f0-9]{24})\.([A-Za-z0-9_-]{10,64})$/.exec((token ?? '').trim());
  if (!match) return null;
  const expected = Buffer.from(mac(match[1], secret));
  const given = Buffer.from(match[2]);
  return expected.length === given.length && timingSafeEqual(expected, given) ? match[1] : null;
}

export function isOptOutReply(text: string, words: readonly string[]): boolean {
  const clean = (text ?? '').replace(/[ً-ْ]/g, '').trim().toLowerCase();
  return words.some((word) => clean === word.toLowerCase());
}
