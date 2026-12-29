import 'server-only';
import { cache } from 'react';
import { ApiError, gql } from './api';
import { resolveHost } from './host';
import { platformCacheTag } from './page-data';
import { MY_COURSES, STORE_COURSE, STORE_COURSE_ACCESS, STORE_COURSES, STORE_COURSE_PROGRESS, STORE_LESSON } from './queries';
import { studentRequest } from './student-session';
import { getI18n } from './i18n/current';

export type LessonKind = EnumKey<typeof LessonKindEnum>;

export interface StoreCourse {
  scid: string;
  title: string;
  slug: string;
  description: string | null;
  cover: string | null;
  access: EnumKey<typeof CourseAccessEnum>;
  certificate: boolean;
  stats: { lessons: number; durationSec: number };
  rating: CourseRating;
  instructors: CourseInstructor[];
  categories: CourseCategoryRef[];
}

export type { CourseInstructor } from './instructor-types';
import type { CourseCategoryRef } from './category-types';
import type { CourseInstructor } from './instructor-types';
import type {
  AccessReason,
  CourseAccess as CourseAccessEnum,
  EnumKey,
  LessonKind as LessonKindEnum,
} from '@academyos/enums';

export interface CourseRating {
  count: number;
  average: number | null;
  breakdown: number[];
}

export interface StoreSection {
  _id: string;
  parent: string | null;
  title: string;
  position: number;
}

export interface StoreLesson {
  _id: string;
  section: string | null;
  title: string;
  kind: LessonKind;
  durationSec: number | null;
  preview: boolean;
  position: number;
}

export interface LessonPlayback {
  manifestUrl: string;
  expiresAt: string;
  watermark: string;
}

export interface LessonDownload {
  url: string;
  expiresAt: string;
  name: string;
  mimetype: string;
  sizeInBytes: number;
}

export interface LessonCheckpoint {
  _id: string;
  atSec: number;
  question: string;
  options: string[];
  passed: boolean;
}

export interface LessonContent extends StoreLesson {
  body: string | null;
  mediaPending: boolean;
  playback: LessonPlayback | null;
  download: LessonDownload | null;
  attachments: (LessonDownload & { id: string })[];
  checkpoints: LessonCheckpoint[];
}

const tagsFor = (host: string) => ({ tags: [platformCacheTag(host)] });

const contentLocale = async () => (await getI18n()).content;

export const getStoreCourses = cache(async (instructor?: string, category?: string): Promise<StoreCourse[]> => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  const data = await gql<{ storeCourses: { courses: StoreCourse[] } }>(STORE_COURSES, {
    variables: { host, locale, instructor: instructor ?? null, category: category ?? null },
    ...tagsFor(host),
  });
  return data.storeCourses.courses;
});

export const getStoreCourse = cache(async (slug: string) => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);

  try {
    const data = await gql<{
      storeCourse: {
        course: StoreCourse;
        sections: StoreSection[];
        lessons: StoreLesson[];
      };
    }>(STORE_COURSE, { variables: { host, slug, locale }, ...tagsFor(host) });
    return data.storeCourse;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
});

export const getLessonContent = cache(async (courseSlug: string, lessonId: string) => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);

  try {
    const data = await studentRequest<{
      storeLesson: {
        course: { title: string; slug: string };
        lesson: LessonContent;
      };
    }>(STORE_LESSON, { host, course: courseSlug, lesson: lessonId, locale });
    return data.storeLesson;
  } catch (error) {
    if (isNotFound(error)) return null;
    if (error instanceof ApiError && error.code === 'ACCESS_REQUIRED') return 'locked' as const;
    throw error;
  }
});

export interface CourseAccess {
  allowed: boolean;
  reason: EnumKey<typeof AccessReason>;
  endsAt: string | null;
}

export const getCourseAccess = cache(async (slug: string, signedIn: boolean): Promise<CourseAccess | null> => {
  if (!signedIn) return null;
  const host = await resolveHost();

  try {
    const data = await studentRequest<{
      storeCourseAccess: { access: CourseAccess };
    }>(STORE_COURSE_ACCESS, {
      host,
      slug,
    });
    return data.storeCourseAccess.access;
  } catch {
    return null;
  }
});

export interface LessonProgress {
  lesson: string;
  watchedSec: number;
  durationSec: number;
  lastPositionSec: number;
  completedAt: string | null;
}

export interface CourseCompletion {
  total: number;
  completed: number;
  ratio: number;
  finished: boolean;
}

export interface CourseProgress {
  lessons: LessonProgress[];
  completion: CourseCompletion;
  certificateCode: string | null;
}

export const getCourseProgress = cache(async (slug: string, signedIn: boolean): Promise<CourseProgress | null> => {
  if (!signedIn) return null;
  const host = await resolveHost();

  try {
    const data = await studentRequest<{
      storeCourseProgress: CourseProgress;
    }>(STORE_COURSE_PROGRESS, {
      host,
      slug,
    });
    return data.storeCourseProgress;
  } catch {
    return null;
  }
});

export interface MyCourse {
  course: Pick<StoreCourse, 'scid' | 'title' | 'slug' | 'cover'>;
  endsAt: string | null;
}

export async function getMyCourses(): Promise<MyCourse[]> {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  try {
    const data = await studentRequest<{ myCourses: { courses: MyCourse[] } }>(MY_COURSES, { host, locale });
    return data.myCourses.courses;
  } catch (error) {
    console.error('myCourses failed:', error instanceof Error ? error.message : error);
    return [];
  }
}

const isNotFound = (error: unknown): boolean => error instanceof ApiError && (error.statusCode === 404 || error.code === 'NOT_FOUND');
