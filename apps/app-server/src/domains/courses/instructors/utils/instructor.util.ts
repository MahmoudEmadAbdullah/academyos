import { INSTRUCTOR_LIMITS } from '@academyos/constants';

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export const cleanLine = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '';

export const cleanText = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(/\r\n/g, '\n').trim().replace(/\n{3,}/g, '\n\n').slice(0, max) : '';

export function normalizeInstructorSlug(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const slug = raw
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, INSTRUCTOR_LIMITS.slug)
    .replace(/-+$/g, '');
  return slug && SLUG_PATTERN.test(slug) ? slug : null;
}

export function instructorSlugCandidate(base: string, attempt: number): string {
  if (attempt <= 1) return base;
  const suffix = `-${attempt}`;
  return `${base.slice(0, INSTRUCTOR_LIMITS.slug - suffix.length).replace(/-+$/g, '')}${suffix}`;
}

export function normalizeInstructorPhoto(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return /^(media|asset):\/\/[\w.\-:/]+$/.test(value) ? value : null;
}

export function normalizeSubjects(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    const subject = cleanLine(item, INSTRUCTOR_LIMITS.subject);
    const key = subject.toLowerCase();
    if (!subject || seen.has(key)) continue;
    seen.add(key);
    result.push(subject);
    if (result.length >= INSTRUCTOR_LIMITS.subjects) break;
  }
  return result;
}

export function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids.map((id) => String(id).trim()).filter(Boolean))];
}
