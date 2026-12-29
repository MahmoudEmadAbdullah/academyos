import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { withCourseStats } from './find-platform-courses.service';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class FindPublishedCoursesByIdsService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  async execute(platformId: string, ids: string[]) {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return [];

    const rows = await this.model
      .aggregate([
        {
          $match: {
            _id: { $in: valid.map((id) => new Types.ObjectId(id)) },
            platform: new Types.ObjectId(platformId),
            status: CourseStatus.PUBLISHED,
            deleted: false,
          },
        },
        ...withCourseStats(true),
      ])
      .exec();

    const order = new Map(valid.map((id, index) => [id, index]));
    return rows.sort((a, b) => (order.get(String(a._id)) ?? 0) - (order.get(String(b._id)) ?? 0));
  }
}
