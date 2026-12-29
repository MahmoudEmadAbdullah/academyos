import { MARKETING_AD_ID_MAX, MARKETING_CTA_MAX, MARKETING_EMPTY_VALUES, MARKETING_PAGE_KINDS, MARKETING_PAGE_MAX, MARKETING_SOURCE_ALIASES, MARKETING_SUBJECT_MAX, MARKETING_UTM_MAX, type MarketingPageKind } from 'src/shared/constants';
import {
  CUSTOMER_SEGMENTS,
  CustomerSegment,
  HEARD_FROM_OPTIONS,
  HeardFrom,
  MARKETING_AD_ID_KEYS,
  STUDENT_BANDS,
  StudentBand,
} from '@academyos/constants';

export interface CampaignTag {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
}

export interface AttributionPage {
  kind: MarketingPageKind;
  slug: string;
  cta: string | null;
}

export interface RawAttribution {
  last?: Partial<Record<keyof CampaignTag | `utm_${keyof CampaignTag}`, unknown>> | null;
  first?: Partial<Record<keyof CampaignTag | `utm_${keyof CampaignTag}`, unknown>> | null;
  lastAt?: unknown;
  click?: unknown;
  landing?: unknown;
  referrer?: unknown;
  adIds?: { key?: unknown; value?: unknown }[] | null;
  page?: { kind?: unknown; slug?: unknown; cta?: unknown } | null;
  heardFrom?: unknown;
  segment?: unknown;
  students?: unknown;
  subject?: unknown;
}

export interface NormalizedAttribution {
  last: CampaignTag | null;
  first: CampaignTag | null;
  raw: { last: CampaignTag | null; first: CampaignTag | null };
  lastAt: Date | null;
  click: string | null;
  landing: string | null;
  referrerHost: string | null;
  adIds: Record<string, string>;
  page: AttributionPage | null;
  heardFrom: HeardFrom | null;
  segment: CustomerSegment | null;
  students: StudentBand | null;
  subject: string | null;
}

const TAG_KEYS = ['source', 'medium', 'campaign', 'content', 'term'] as const;
const EMPTY = new Set<string>(MARKETING_EMPTY_VALUES);
const OBJECT_ID = /^[a-f0-9]{24}$/;

const text = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string') return null;
  const cleaned = value
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .replace(/\p{Cc}/gu, '')
    .trim()
    .slice(0, max)
    .trim();
  return cleaned || null;
};

const decode = (value: string): string => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

export function canonicalSource(value: string): string {
  const exact = MARKETING_SOURCE_ALIASES[value];
  if (exact) return exact;
  for (const [alias, source] of Object.entries(MARKETING_SOURCE_ALIASES)) {
    if (alias.includes('.') && value.endsWith(`.${alias}`)) return source;
  }
  return value;
}

const tagValue = (value: unknown): string | null => {
  const raw = text(typeof value === 'string' ? decode(value) : value, MARKETING_UTM_MAX);
  if (!raw || EMPTY.has(raw.toLowerCase()) || /\{\{.*\}\}/.test(raw)) return null;
  if (/[<>"'`]/.test(raw)) return null;
  const lower = raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N} _.\-+|:/]/gu, '')
    .trim();
  if (!lower || EMPTY.has(lower)) return null;
  return lower;
};

const rawValue = (value: unknown): string | null => text(value, MARKETING_UTM_MAX);

const pick = (input: Record<string, unknown>, key: (typeof TAG_KEYS)[number]): unknown => input[key] ?? input[`utm_${key}`];

export function normalizeTag(input: RawAttribution['last']): CampaignTag | null {
  if (!input || typeof input !== 'object') return null;
  const source = tagValue(pick(input, 'source'));
  const tag: CampaignTag = {
    source: source ? canonicalSource(source) : null,
    medium: tagValue(pick(input, 'medium')),
    campaign: tagValue(pick(input, 'campaign')),
    content: tagValue(pick(input, 'content')),
    term: tagValue(pick(input, 'term')),
  };
  return tag.source || tag.campaign ? tag : null;
}

const rawTag = (input: RawAttribution['last']): CampaignTag | null => {
  if (!input || typeof input !== 'object') return null;
  const tag = Object.fromEntries(TAG_KEYS.map((key) => [key, rawValue(pick(input, key))])) as unknown as CampaignTag;
  return TAG_KEYS.some((key) => tag[key]) ? tag : null;
};

export function normalizePath(value: unknown): string | null {
  const raw = text(value, 500);
  if (!raw) return null;
  let path = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      path = new URL(raw).pathname;
    } catch {
      return null;
    }
  }
  path = decode(path.split(/[?#]/)[0]);
  if (!path.startsWith('/')) return null;
  return path.slice(0, MARKETING_PAGE_MAX) || null;
}

export function referrerHost(value: unknown): string | null {
  const raw = text(value, 500);
  if (!raw) return null;
  try {
    const host = new URL(/^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`).hostname.toLowerCase();
    return /^[a-z0-9.-]{3,253}$/.test(host) && host.includes('.') ? host.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}

const oneOf = <T extends string>(list: readonly T[], value: unknown): T | null =>
  typeof value === 'string' && (list as readonly string[]).includes(value.trim()) ? (value.trim() as T) : null;

export function normalizeAttribution(input: RawAttribution | null | undefined): NormalizedAttribution {
  const value = input && typeof input === 'object' ? input : {};
  const adIds: Record<string, string> = {};
  for (const entry of Array.isArray(value.adIds) ? value.adIds.slice(0, 20) : []) {
    const key = typeof entry?.key === 'string' ? entry.key.trim().toLowerCase() : '';
    const id = typeof entry?.value === 'string' ? entry.value.trim() : '';
    if ((MARKETING_AD_ID_KEYS as readonly string[]).includes(key) && /^[\w.\-~]{4,}$/.test(id)) {
      adIds[key] = id.slice(0, MARKETING_AD_ID_MAX);
    }
  }

  const pageKind = oneOf(MARKETING_PAGE_KINDS, value.page?.kind);
  const pageSlug = pageKind ? text(typeof value.page?.slug === 'string' ? decode(value.page.slug) : null, MARKETING_PAGE_MAX) : null;
  const cta = text(value.page?.cta, MARKETING_CTA_MAX);

  const click = typeof value.click === 'string' ? value.click.trim().toLowerCase() : '';
  const lastAtMs = typeof value.lastAt === 'number' ? value.lastAt : typeof value.lastAt === 'string' ? Number(value.lastAt) : NaN;
  const nowMs = Date.now();
  const lastAt = Number.isFinite(lastAtMs) && lastAtMs > nowMs - 366 * 86_400_000 && lastAtMs < nowMs + 3_600_000 ? new Date(lastAtMs) : null;

  return {
    last: normalizeTag(value.last),
    first: normalizeTag(value.first),
    raw: { last: rawTag(value.last), first: rawTag(value.first) },
    lastAt,
    click: OBJECT_ID.test(click) ? click : null,
    landing: normalizePath(value.landing),
    referrerHost: referrerHost(value.referrer),
    adIds,
    page: pageKind && pageSlug ? { kind: pageKind, slug: pageSlug.replace(/^\/+|\/+$/g, '') || '/', cta: cta ? cta.toLowerCase() : null } : null,
    heardFrom: oneOf(HEARD_FROM_OPTIONS, value.heardFrom),
    segment: oneOf(CUSTOMER_SEGMENTS, value.segment),
    students: oneOf(STUDENT_BANDS, value.students),
    subject: text(value.subject, MARKETING_SUBJECT_MAX),
  };
}

export const sameJourneyTag = (a: CampaignTag | null, b: CampaignTag | null): boolean =>
  (a?.source ?? null) === (b?.source ?? null) && (a?.campaign ?? null) === (b?.campaign ?? null);
