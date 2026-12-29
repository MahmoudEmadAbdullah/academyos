import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { CheckCourseAccessService, coveringUntil } from './check-course-access.service';
import { CourseAccess, CourseStatus } from '@academyos/enums';

@Injectable()
export class FindAccessibleCoursesService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly checkCourseAccessService: CheckCourseAccessService,
  ) {}

  async execute(platformId: string, platformAccountId: string) {
    const platform = new Types.ObjectId(platformId);

    const active = await this.checkCourseAccessService.activeEntitlements(platformAccountId, platform);
    if (!active.length) return [];

    const courses = await this.courseModel
      .find({ platform, status: CourseStatus.PUBLISHED, access: CourseAccess.PAID, deleted: false })
      .sort({ position: 1 });

    const results: { course: CourseDocument; endsAt: Date | null }[] = [];
    for (const course of courses) {
      const endsAt = coveringUntil(active, course._id as Types.ObjectId);
      if (endsAt !== undefined) results.push({ course, endsAt });
    }
    return results;
  }
}
