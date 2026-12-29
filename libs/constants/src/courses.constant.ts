export const LESSON_ATTACHMENTS_MAX = 10;

export const ROOM_LIMITS = { name: 80, perPlatform: 40 } as const;

export const CLASS_SESSION_LIMITS = {
  title: 80,
  notes: 500,
  place: 160,
  url: 500,
  minDurationMin: 15,
  maxDurationMin: 600,
  maxRepeatWeeks: 26,
} as const;

export const INSTRUCTOR_LIMITS = {
  perPlatform: 200,
  perCourse: 1,
  name: 80,
  title: 120,
  bio: 2000,
  subjects: 8,
  subject: 40,
  slug: 60,
  picked: 24,
} as const;

export const INSTRUCTORS_PAGE_PATH = '/instructors';

export const CATEGORY_LIMITS = {
  perPlatform: 60,
  perParent: 24,
  perCourse: 3,
  bulkCourses: 100,
  name: 60,
  shortName: 24,
  description: 200,
  slug: 60,
  label: 24,
  previousSlugs: 10,
} as const;
