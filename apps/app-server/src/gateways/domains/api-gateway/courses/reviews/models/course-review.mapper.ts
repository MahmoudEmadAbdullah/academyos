import { CourseReviewDocument } from 'src/domains/courses/reviews/schemas/course-review.schema';
import { publicReviewerName } from 'src/domains/courses/reviews/utils/course-rating.util';
import { ApiCourseRating, ApiCourseReview, ApiPublicCourseReview } from './course-review.model';

type Author = { _id: unknown; displayName?: string | null; phone?: string | null } | null;
type CourseRef = { _id: unknown; title?: string; slug?: string } | null;

export function toApiCourseRating(course: { reviewsCount?: number; averageRating?: number | null; ratingBreakdown?: number[] }): ApiCourseRating {
  const breakdown = course.ratingBreakdown?.length === 5 ? course.ratingBreakdown : [0, 0, 0, 0, 0];
  return { count: course.reviewsCount ?? 0, average: course.averageRating ?? null, breakdown };
}

export function toPublicReview(review: CourseReviewDocument): ApiPublicCourseReview {
  const author = review.platformAccount as unknown as Author;
  return {
    _id: String(review._id),
    rating: review.rating,
    comment: review.comment ?? '',
    name: publicReviewerName(author?.displayName),
    completed: review.completed,
    createdAt: review.createdAt ?? new Date(),
  };
}

export function toApiCourseReview(review: CourseReviewDocument): ApiCourseReview {
  const author = review.platformAccount as unknown as Author;
  const course = review.course as unknown as CourseRef;
  return {
    _id: String(review._id),
    rating: review.rating,
    comment: review.comment ?? '',
    status: review.status,
    completed: review.completed,
    student: author && typeof author === 'object' && '_id' in author
      ? { _id: String(author._id), name: author.displayName ?? null, phone: author.phone ?? null }
      : null,
    course: course?.title ? { _id: String(course._id), title: course.title, slug: course.slug ?? '' } : null,
    createdAt: review.createdAt ?? new Date(),
    updatedAt: review.updatedAt ?? new Date(),
    moderatedAt: review.moderatedAt ?? null,
  };
}
