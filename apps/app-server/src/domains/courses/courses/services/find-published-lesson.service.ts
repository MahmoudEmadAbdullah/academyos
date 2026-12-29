import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Course, CourseDocument } from '../schemas/course.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { isLessonReady } from '../utils/lesson-ready.util';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class FindPublishedLessonService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
  ) {}

  async execute(
    platformId: string,
    courseSlug: string,
    lessonId: string,
  ): Promise<{ course: CourseDocument; lesson: LessonDocument }> {
    const platform = new Types.ObjectId(platformId);

    const course = await this.courseModel.findOne({
      platform,
      slug: courseSlug.trim().toLowerCase(),
      status: CourseStatus.PUBLISHED,
      deleted: false,
    });
    if (!course) throw new NotFoundException('الدرس غير موجود');

    const query = resolveIdQuery(lessonId);
    const lesson = query
      ? await this.lessonModel.findOne({ ...query, platform, course: course._id, deleted: false })
      : null;

    if (!lesson || !isLessonReady(lesson)) throw new NotFoundException('الدرس غير موجود');

    return { course, lesson };
  }
}
