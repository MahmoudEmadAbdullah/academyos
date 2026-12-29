import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { CourseReview, CourseReviewDocument } from '../schemas/course-review.schema';
import { summarizeRatings } from '../utils/course-rating.util';

@Injectable()
export class RecomputeCourseRatingService {
  constructor(
    @InjectModel(CourseReview.name) private readonly reviewModel: Model<CourseReviewDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(courseId: Types.ObjectId | string): Promise<void> {
    const course = new Types.ObjectId(String(courseId));
    const rows = await this.reviewModel.aggregate<{ _id: number; count: number }>([
      { $match: { course } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    const summary = summarizeRatings(rows.map((row) => ({ rating: row._id, count: row.count })));
    await this.courseModel.updateOne(
      { _id: course },
      { $set: { reviewsCount: summary.count, averageRating: summary.average, ratingBreakdown: summary.breakdown } },
    );
  }
}
