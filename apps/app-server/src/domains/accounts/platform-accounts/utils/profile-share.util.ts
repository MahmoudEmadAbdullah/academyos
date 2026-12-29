import { createHmac, timingSafeEqual } from 'node:crypto';

const MAC_LENGTH = 22;

const mac = (accountId: string, version: number, secret: string): string =>
  createHmac('sha256', `profile-share:${secret}`).update(`${accountId}:${version}`).digest('base64url').slice(0, MAC_LENGTH);

export function signProfileToken(accountId: string, version: number, secret: string): string {
  return `${accountId}.${mac(accountId, version, secret)}`;
}

export function readProfileToken(token: string): { accountId: string; mac: string } | null {
  const match = /^([a-f0-9]{24})\.([A-Za-z0-9_-]{10,64})$/.exec(token.trim());
  return match ? { accountId: match[1], mac: match[2] } : null;
}

export function verifyProfileToken(token: string, version: number, secret: string): boolean {
  const parsed = readProfileToken(token);
  if (!parsed) return false;
  const expected = Buffer.from(mac(parsed.accountId, version, secret));
  const given = Buffer.from(parsed.mac);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
