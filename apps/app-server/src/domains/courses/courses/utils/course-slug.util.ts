import { randomBytes } from 'node:crypto';

export function slugFromTitle(title: string): string {
  const latin = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

  return latin.length >= 3 ? latin : randomSlug();
}

export const randomSlug = (): string => `course-${randomBytes(3).toString('hex')}`;
