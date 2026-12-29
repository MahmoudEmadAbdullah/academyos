import { courseFilter, currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COURSE_REVIEWS_PAGE_SIZE } from 'src/shared/constants';
import { CourseReview, CourseReviewDocument } from '../schemas/course-review.schema';
import { RatingSummary, summarizeRatings } from '../utils/course-rating.util';
import { CourseReviewStatus } from '@academyos/enums';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export interface ReviewAuthor {
  _id: unknown;
  displayName?: string | null;
  phone?: string | null;
}

export interface ReviewsPage<T> {
  rows: T[];
  total: number;
  page: number;
  pages: number;
}

export interface ReviewCounts {
  pending: number;
  approved: number;
  hidden: number;
}

@Injectable()
export class FindCourseReviewsService {
  constructor(@InjectModel(CourseReview.name) private readonly model: Model<CourseReviewDocument>) {}

  async approved(platformId: string, courseId: Types.ObjectId | string, page = 1): Promise<ReviewsPage<CourseReviewDocument>> {
    const filter = {
      platform: new Types.ObjectId(platformId),
      course: new Types.ObjectId(String(courseId)),
      status: CourseReviewStatus.APPROVED,
    };
    return this.paginate(filter, page, 'displayName');
  }

  mine(platformAccountId: string, courseId: Types.ObjectId | string): Promise<CourseReviewDocument | null> {
    return this.model.findOne({
      course: new Types.ObjectId(String(courseId)),
      platformAccount: new Types.ObjectId(platformAccountId),
    });
  }

  pendingCount(platformId: string): Promise<number> {
    return this.model.countDocuments({
      platform: new Types.ObjectId(platformId),
      status: CourseReviewStatus.PENDING,
      ...courseFilter(currentStaffScope()),
    });
  }

  async forPlatform(
    platformId: string,
    filter: { course?: string | null; status?: CourseReviewStatus | null; search?: string | null; page?: number },
  ): Promise<ReviewsPage<CourseReviewDocument> & { counts: ReviewCounts; rating: RatingSummary }> {
    const platform = new Types.ObjectId(platformId);
    const base: Record<string, unknown> = { platform, ...courseFilter(currentStaffScope()) };
    if (filter.course && Types.ObjectId.isValid(filter.course)) {
      base.course = inScope(currentStaffScope(), filter.course) ? new Types.ObjectId(filter.course) : { $in: [] };
    }

    const query: Record<string, unknown> = { ...base };
    if (filter.status) query.status = filter.status;
    const search = filter.search?.trim();
    if (search) query.comment = { $regex: escapeRegex(search.slice(0, 80)), $options: 'i' };

    const [page, grouped, stars] = await Promise.all([
      this.paginate(query, filter.page ?? 1, 'displayName phone', true),
      this.model.aggregate<{ _id: CourseReviewStatus; count: number }>([
        { $match: base },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.model.aggregate<{ _id: number; count: number }>([
        { $match: base },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    const counts: ReviewCounts = { pending: 0, approved: 0, hidden: 0 };
    for (const row of grouped) counts[row._id] = row.count;
    return { ...page, counts, rating: summarizeRatings(stars.map((row) => ({ rating: row._id, count: row.count }))) };
  }

  private async paginate(
    filter: Record<string, unknown>,
    page: number,
    authorFields: string,
    withCourse = false,
  ): Promise<ReviewsPage<CourseReviewDocument>> {
    const current = Math.max(1, Math.floor(page) || 1);
    const query = this.model
      .find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((current - 1) * COURSE_REVIEWS_PAGE_SIZE)
      .limit(COURSE_REVIEWS_PAGE_SIZE)
      .populate('platformAccount', authorFields);
    if (withCourse) query.populate('course', 'title slug');

    const [rows, total] = await Promise.all([query, this.model.countDocuments(filter)]);
    return { rows, total, page: current, pages: Math.max(1, Math.ceil(total / COURSE_REVIEWS_PAGE_SIZE)) };
  }
}
