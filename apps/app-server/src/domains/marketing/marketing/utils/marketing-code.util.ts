import { randomInt } from 'crypto';
import { MARKETING_CODE_ALPHABET, MARKETING_CODE_LENGTH } from 'src/shared/constants';

export function marketingCode(length = MARKETING_CODE_LENGTH): string {
  let code = '';
  for (let index = 0; index < length; index++) code += MARKETING_CODE_ALPHABET[randomInt(MARKETING_CODE_ALPHABET.length)];
  return code;
}

export function allowedDestination(raw: string, hosts: string[]): URL | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  const local = host === 'localhost' || host === '127.0.0.1';
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) return null;
  if (url.username || url.password) return null;
  const ok = hosts.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  return ok ? url : null;
}

export const marketingLinkHosts = (): string[] =>
  (process.env.MARKETING_LINK_HOSTS || 'academyos.example,localhost')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
