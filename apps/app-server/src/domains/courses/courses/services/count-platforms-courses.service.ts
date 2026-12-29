import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class CountPlatformsCoursesService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  async execute(platformIds: string[]): Promise<Map<string, number>> {
    if (!platformIds.length) return new Map();

    const rows = await this.model.aggregate<{ _id: Types.ObjectId; count: number }>([
      {
        $match: {
          platform: { $in: platformIds.map((id) => new Types.ObjectId(id)) },
          status: CourseStatus.PUBLISHED,
          deleted: false,
        },
      },
      { $group: { _id: '$platform', count: { $sum: 1 } } },
    ]);

    return new Map(rows.map((row) => [String(row._id), row.count]));
  }
}
