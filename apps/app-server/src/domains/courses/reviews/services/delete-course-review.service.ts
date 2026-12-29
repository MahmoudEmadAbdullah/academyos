import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseReview, CourseReviewDocument } from '../schemas/course-review.schema';
import { RecomputeCourseRatingService } from './recompute-course-rating.service';

@Injectable()
export class DeleteCourseReviewService {
  constructor(
    @InjectModel(CourseReview.name) private readonly model: Model<CourseReviewDocument>,
    private readonly recomputeCourseRatingService: RecomputeCourseRatingService,
  ) {}

  async execute(platformAccountId: string, courseId: Types.ObjectId | string): Promise<boolean> {
    const course = new Types.ObjectId(String(courseId));
    const result = await this.model.deleteOne({ course, platformAccount: new Types.ObjectId(platformAccountId) });
    if (result.deletedCount) await this.recomputeCourseRatingService.execute(course);
    return result.deletedCount > 0;
  }
}
