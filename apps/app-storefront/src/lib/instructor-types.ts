import type { Block, Section } from '@/types/platform';

export interface ResolvedInstructor {
  id: string;
  slug: string;
  href: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo: string | null;
  subjects: string[];
  courses: number;
  rating: { average: number | null; count: number };
}

export interface CourseCardInstructor {
  name: string;
  slug: string;
  href: string;
  photo: string | null;
}

export interface CourseInstructor extends CourseCardInstructor {
  title: string | null;
  courses: number;
}

export interface StoreInstructorProfile {
  slug: string;
  href: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo: string | null;
  subjects: string[];
  courses: number;
  ratingAverage: number | null;
  ratingCount: number;
}

const LIVE_INSTRUCTOR = 'live-instructor';

export function instructorBlocks(section: Section, manual: Block[]): Block[] {
  const live = (section.resolved?.instructors as ResolvedInstructor[] | undefined) ?? [];
  if (!live.length) return manual;
  return live.map((person) => ({
    id: `instructor-${person.id}`,
    type: LIVE_INSTRUCTOR,
    settings: {
      name: person.name,
      role: person.title ?? undefined,
      field: person.subjects[0] ?? undefined,
      image: person.photo ?? undefined,
      rating: person.rating.average ?? undefined,
      courses: person.courses || undefined,
      href: person.href,
    },
  }));
}

export const editableBlockId = (block: Block): string | undefined => (block.type === LIVE_INSTRUCTOR ? undefined : block.id);

export const tutorHref = (settings: object): string | undefined => {
  const href = (settings as { href?: unknown }).href;
  return typeof href === 'string' && href.startsWith('/instructors/') ? href : undefined;
};

export interface StoreInstructorSlot {
  weekday: number;
  start: string;
  end: string;
  title: string;
  place: string | null;
  online: boolean;
  courseTitle: string | null;
  courseSlug: string | null;
  group: string | null;
}
