import type { CourseReviewStatus, EnumKey } from '@academyos/enums';

export type ReviewStatus = EnumKey<typeof CourseReviewStatus>;

export interface PublicReview {
  _id: string;
  rating: number;
  comment: string;
  name: string | null;
  completed: boolean;
  createdAt: string;
}

export interface MyCourseReview {
  allowed: boolean;
  reason: string | null;
  review: {
    rating: number;
    comment: string;
    status: ReviewStatus;
    updatedAt: string;
  } | null;
}

export const REVIEW_COMMENT_MAX = 600;
