import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { COURSE_REVIEW_COMMENT_MAX } from 'src/shared/constants';
import { CourseDocument } from '../../courses/schemas/course.schema';
import { CourseReview, CourseReviewDocument } from '../schemas/course-review.schema';
import { CheckReviewEligibilityService } from './check-review-eligibility.service';
import { RecomputeCourseRatingService } from './recompute-course-rating.service';
import { CourseReviewStatus } from '@academyos/enums';

export interface SaveCourseReviewInput {
  platform: string;
  platformAccount: string;
  course: CourseDocument;
  rating: number;
  comment: string | null;
}

@Injectable()
export class SaveCourseReviewService {
  constructor(
    @InjectModel(CourseReview.name) private readonly model: Model<CourseReviewDocument>,
    private readonly checkReviewEligibilityService: CheckReviewEligibilityService,
    private readonly recomputeCourseRatingService: RecomputeCourseRatingService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(input: SaveCourseReviewInput): Promise<CourseReviewDocument> {
    if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
      throw new BadRequestException('يُرجى اختيار تقييم من نجمة إلى خمس نجوم');
    }
    const comment = (input.comment ?? '').replace(/\r\n/g, '\n').trim();
    if (comment.length > COURSE_REVIEW_COMMENT_MAX) {
      throw new BadRequestException(`أقصى طول للتعليق ${COURSE_REVIEW_COMMENT_MAX} حرف`);
    }

    const eligibility = await this.checkReviewEligibilityService.execute(input.platformAccount, input.course);
    if (!eligibility.allowed) {
      throw new ForbiddenException({
        code: eligibility.reason === 'NOT_STARTED' ? 'REVIEW_NOT_STARTED' : 'REVIEW_NO_ACCESS',
        message:
          eligibility.reason === 'NOT_STARTED'
            ? 'يمكنك تقييم الكورس بعد إتمام درس واحد على الأقل'
            : 'التقييم متاح للطلاب المشتركين في الكورس',
      });
    }

    const review = await this.model.findOneAndUpdate(
      { course: input.course._id, platformAccount: new Types.ObjectId(input.platformAccount) },
      {
        $set: {
          rating: input.rating,
          comment,
          completed: eligibility.completed,
          status: CourseReviewStatus.PENDING,
          moderatedBy: null,
          moderatedAt: null,
        },
        $setOnInsert: { platform: new Types.ObjectId(input.platform) },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    await this.recomputeCourseRatingService.execute(input.course._id as Types.ObjectId);
    this.notifyService.reviewPending(review, input.course.title, input.rating);
    return review;
  }
}
