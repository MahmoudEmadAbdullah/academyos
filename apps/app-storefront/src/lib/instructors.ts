import 'server-only';
import { cache } from 'react';
import { gql } from './api';
import { resolveHost } from './host';
import { getI18n } from './i18n/current';
import { platformCacheTag } from './page-data';
import { STORE_INSTRUCTOR, STORE_COURSE_SCHEDULE, STORE_INSTRUCTOR_SCHEDULE, STORE_INSTRUCTORS } from './queries';
import type { StoreInstructorProfile, StoreInstructorSlot } from './instructor-types';

const contentLocale = async () => (await getI18n()).content;

export const getStoreInstructor = cache(async (slug: string): Promise<StoreInstructorProfile | null> => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  const data = await gql<{ storeInstructor: { instructor: StoreInstructorProfile | null } }>(STORE_INSTRUCTOR, {
    variables: { host, slug, locale },
    tags: [platformCacheTag(host)],
  });
  return data.storeInstructor.instructor;
});

export const getStoreInstructors = cache(async (): Promise<StoreInstructorProfile[]> => {
  const [host, locale] = await Promise.all([resolveHost(), contentLocale()]);
  const data = await gql<{ storeInstructors: { instructors: StoreInstructorProfile[] } }>(STORE_INSTRUCTORS, {
    variables: { host, locale },
    tags: [platformCacheTag(host)],
  });
  return data.storeInstructors.instructors;
});

export const getInstructorSchedule = cache(async (slug: string): Promise<StoreInstructorSlot[]> => {
  try {
    const host = await resolveHost();
    const data = await gql<{ storeInstructorSchedule: { slots: StoreInstructorSlot[] } }>(STORE_INSTRUCTOR_SCHEDULE, {
      variables: { host, slug },
      tags: [platformCacheTag(host)],
    });
    return data.storeInstructorSchedule.slots;
  } catch {
    return [];
  }
});

export const getCourseSchedule = cache(async (slug: string): Promise<StoreInstructorSlot[]> => {
  try {
    const host = await resolveHost();
    const data = await gql<{ storeCourseSchedule: { slots: StoreInstructorSlot[] } }>(STORE_COURSE_SCHEDULE, {
      variables: { host, slug },
      tags: [platformCacheTag(host)],
    });
    return data.storeCourseSchedule.slots;
  } catch {
    return [];
  }
});
