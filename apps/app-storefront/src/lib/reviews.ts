import { cache } from 'react';
import { gql } from './api';
import type { CourseRating } from './courses';
import { resolveHost } from './host';
import { platformCacheTag } from './page-data';
import { MY_COURSE_REVIEW, STORE_COURSE_REVIEWS } from './queries';
import { studentRequest } from './student-session';
import type { MyCourseReview, PublicReview } from './review-types';

export type { MyCourseReview, PublicReview, ReviewStatus } from './review-types';

export interface CourseReviews {
  rating: CourseRating;
  reviews: PublicReview[];
  total: number;
  page: number;
  pages: number;
}

export const getCourseReviews = cache(async (slug: string, page = 1): Promise<CourseReviews | null> => {
  const host = await resolveHost();
  try {
    const data = await gql<{ storeCourseReviews: CourseReviews }>(STORE_COURSE_REVIEWS, {
      variables: { host, course: slug, page },
      tags: [platformCacheTag(host)],
    });
    return data.storeCourseReviews;
  } catch {
    return null;
  }
});

export const getMyCourseReview = cache(async (slug: string, signedIn: boolean): Promise<MyCourseReview | null> => {
  if (!signedIn) return null;
  try {
    const data = await studentRequest<{ myCourseReview: MyCourseReview }>(MY_COURSE_REVIEW, {
      host: await resolveHost(),
      course: slug,
    });
    return data.myCourseReview;
  } catch {
    return null;
  }
});
