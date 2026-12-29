import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { withCourseStats } from './find-platform-courses.service';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class FindPublishedCoursesService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  execute(platformId: string, limit = 100, filter: { instructor?: string | null; categories?: readonly string[] | null } = {}) {
    return this.model
      .aggregate([
        {
          $match: {
            platform: new Types.ObjectId(platformId),
            status: CourseStatus.PUBLISHED,
            deleted: false,
            ...(filter.instructor ? { instructors: new Types.ObjectId(filter.instructor) } : {}),
            ...(filter.categories ? { categories: { $in: filter.categories.map((id) => new Types.ObjectId(id)) } } : {}),
          },
        },
        { $sort: { position: 1, publishedAt: -1 } },
        ...withCourseStats(true),
        { $match: { 'stats.lessons': { $gt: 0 } } },
        { $limit: Math.min(Math.max(limit, 1), 100) },
      ])
      .exec();
  }
}
