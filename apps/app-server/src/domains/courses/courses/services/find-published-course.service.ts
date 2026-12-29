import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { CourseOutline, GetCourseOutlineService } from './get-course-outline.service';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class FindPublishedCourseService {
  constructor(
    @InjectModel(Course.name) private readonly model: Model<CourseDocument>,
    private readonly getCourseOutlineService: GetCourseOutlineService,
  ) {}

  async execute(
    platformId: string,
    slug: string,
  ): Promise<{ course: CourseDocument; outline: CourseOutline }> {
    const course = await this.model.findOne({
      platform: new Types.ObjectId(platformId),
      slug: slug.trim().toLowerCase(),
      status: CourseStatus.PUBLISHED,
      deleted: false,
    });

    if (!course) throw new NotFoundException('الكورس غير موجود');

    const outline = await this.getCourseOutlineService.execute(course._id as Types.ObjectId, {
      onlyReady: true,
    });

    if (!outline.lessons.length) throw new NotFoundException('الكورس غير موجود');

    return { course, outline };
  }
}
