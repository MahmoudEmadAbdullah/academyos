import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CourseDocument } from '../schemas/course.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../utils/lesson-ready.util';
import { FindPlatformCourseService } from './find-platform-course.service';
import { CourseEvents } from 'src/domains/events/events/emitters';
import { CourseStatus } from '@academyos/enums';

@Injectable()
export class PublishCourseService {
  constructor(
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly courseEvents: CourseEvents,
  ) {}

  async execute(platformId: string, id: string, publish: boolean): Promise<CourseDocument> {
    const course = await this.findPlatformCourseService.execute(platformId, id);

    if (!publish) {
      const wasPublished = course.status === CourseStatus.PUBLISHED;
      course.status = CourseStatus.DRAFT;
      const draft = await course.save();
      if (wasPublished) this.courseEvents.unpublished({ _id: draft._id as never, platform: draft.platform });
      return draft;
    }

    if (!course.access) {
      throw new BadRequestException('يُرجى تحديد ما إذا كان الكورس مجانيًّا أم مدفوعًا قبل النشر');
    }

    const hasLesson = await this.lessonModel.exists({
      course: course._id,
      deleted: false,
      ...READY_LESSON_FILTER,
    });

    if (!hasLesson) {
      throw new BadRequestException('يحتاج الكورس إلى درس واحد على الأقل له محتوى قبل النشر');
    }

    course.status = CourseStatus.PUBLISHED;
    course.publishedAt ??= new Date();
    const published = await course.save();
    this.courseEvents.published({ _id: published._id as never, platform: published.platform });
    return published;
  }
}
