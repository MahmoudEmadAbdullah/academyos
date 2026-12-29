import { createHash, timingSafeEqual } from 'crypto';
import { isIP } from 'net';

export const RELAY_IP_HEADER = 'x-academyos-client-ip';
export const RELAY_KEY_HEADER = 'x-academyos-relay-key';

export function normalizeIp(raw: string | null | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const plain = value.startsWith('::ffff:') && isIP(value.slice(7)) === 4 ? value.slice(7) : value;
  return isIP(plain) ? plain : null;
}

function sameSecret(given: string, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export function isTrustedRelay(relayKey: string | string[] | null | undefined, secret: string | null | undefined): boolean {
  const key = Array.isArray(relayKey) ? relayKey[0] : relayKey;
  return Boolean(secret && key && sameSecret(key, secret));
}

export interface ClientIpInput {
  socketIp: string | null | undefined;
  relayIp: string | string[] | null | undefined;
  relayKey: string | string[] | null | undefined;
  secret: string | null | undefined;
}

export function resolveClientIp({ socketIp, relayIp, relayKey, secret }: ClientIpInput): string | null {
  const first = (value: string | string[] | null | undefined) => (Array.isArray(value) ? value[0] : value);
  const key = first(relayKey);
  if (secret && key && sameSecret(key, secret)) {
    const relayed = normalizeIp(first(relayIp));
    if (relayed) return relayed;
  }
  return normalizeIp(socketIp);
}

export function parseTrustProxy(raw: string | null | undefined): boolean | number | string {
  const value = raw?.trim();
  if (!value) return 'loopback, linklocal, uniquelocal';
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^\d+$/.test(value)) return Number(value);
  return value;
}
