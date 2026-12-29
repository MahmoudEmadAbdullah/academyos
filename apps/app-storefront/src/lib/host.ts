import { headers } from 'next/headers';
import { env } from './env';

const DEV_HOST_SUFFIXES = ['lvh.me', 'localhost'] as const;

const SUBDOMAIN_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

const normalizeSubdomain = (value: string | undefined): string | null => {
  const sub = (value ?? '').trim().toLowerCase();
  return SUBDOMAIN_PATTERN.test(sub) ? sub : null;
};

const matchDevSubdomain = (host: string): string | null => {
  for (const suffix of DEV_HOST_SUFFIXES) {
    if (!host.endsWith(`.${suffix}`)) continue;
    const label = host.slice(0, -(suffix.length + 1));
    if (label.includes('.')) return null;
    return normalizeSubdomain(label);
  }
  return null;
};

const isLocalHost = (host: string): boolean => !host || host === 'localhost' || /^\d+(\.\d+){3}$/.test(host);

export async function resolveHost(platformOverride?: string): Promise<string> {
  const headerList = await headers();

  const raw = headerList.get('x-forwarded-host') ?? headerList.get('host') ?? '';
  const host = raw
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');

  const devSubdomain = matchDevSubdomain(host);
  if (devSubdomain) return platformHost(devSubdomain);

  if (isLocalHost(host)) {
    if (env.allowPlatformOverride) {
      const override = normalizeSubdomain(platformOverride);
      if (override) return platformHost(override);
    }
    if (env.devPlatformHost) return env.devPlatformHost;
  }

  return host;
}

export const platformHost = (subdomain: string): string => `${subdomain}.${env.mainPlatformDomain}`;

export function platformOrigin(subdomain: string): string {
  return `https://${platformHost(subdomain)}`;
}

export async function requestOrigin(): Promise<string> {
  const list = await headers();
  const host = (list.get('x-forwarded-host') ?? list.get('host') ?? '').split(',')[0].trim();
  const proto = (list.get('x-forwarded-proto') ?? (/^(localhost|127\.|[^.]+\.lvh\.me)/.test(host) ? 'http' : 'https')).split(',')[0].trim();
  return `${proto}://${host}`;
}
