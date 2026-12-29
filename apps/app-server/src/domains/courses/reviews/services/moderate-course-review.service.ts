import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseReview, CourseReviewDocument } from '../schemas/course-review.schema';
import { CourseReviewStatus } from '@academyos/enums';

@Injectable()
export class ModerateCourseReviewService {
  constructor(@InjectModel(CourseReview.name) private readonly model: Model<CourseReviewDocument>) {}

  async execute(platformId: string, reviewId: string, status: CourseReviewStatus, userId: string): Promise<CourseReviewDocument> {
    if (status === CourseReviewStatus.PENDING) throw new BadRequestException('يُرجى اختيار إظهار التقييم أو إخفائه');
    if (!Types.ObjectId.isValid(reviewId)) throw new NotFoundException('التقييم غير موجود');

    const review = await this.model.findOneAndUpdate(
      { _id: new Types.ObjectId(reviewId), platform: new Types.ObjectId(platformId), ...courseFilter(currentStaffScope()) },
      { $set: { status, moderatedBy: new Types.ObjectId(userId), moderatedAt: new Date() } },
      { new: true },
    );
    if (!review) throw new NotFoundException('التقييم غير موجود');
    return review;
  }
}
