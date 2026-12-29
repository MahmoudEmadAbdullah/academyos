import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Course, CourseDocument } from '../schemas/course.schema';

@Injectable()
export class FindPlatformCourseService {
  constructor(@InjectModel(Course.name) private readonly model: Model<CourseDocument>) {}

  async execute(platformId: string, id: string): Promise<CourseDocument> {
    const query = resolveIdQuery(id);
    if (!query) throw new NotFoundException('الكورس غير موجود');

    const course = await this.model.findOne({
      ...query,
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });

    if (!course || !inScope(currentStaffScope(), course._id as never)) throw new NotFoundException('الكورس غير موجود');
    return course;
  }
}
