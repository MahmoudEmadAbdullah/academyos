import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { CreateLessonDto } from '../dto/course.dto';
import { FindCourseSectionService } from './find-course-section.service';
import { FindPlatformCourseService } from './find-platform-course.service';
import { NextCoursePositionService } from './next-course-position.service';
import { CourseEvents } from 'src/domains/events/events/emitters';

@Injectable()
export class CreateLessonService {
  constructor(
    @InjectModel(Lesson.name) private readonly model: Model<LessonDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findCourseSectionService: FindCourseSectionService,
    private readonly nextCoursePositionService: NextCoursePositionService,
    private readonly courseEvents: CourseEvents,
  ) {}

  async execute(platformId: string, courseId: string, data: CreateLessonDto): Promise<LessonDocument> {
    const course = await this.findPlatformCourseService.execute(platformId, courseId);

    const section = data.section
      ? await this.findCourseSectionService.execute(platformId, data.section, String(course._id))
      : null;

    const sectionId = (section?._id as never) ?? null;

    const lesson = await this.model.create({
      platform: course.platform,
      course: course._id,
      section: sectionId,
      title: data.title.trim(),
      kind: data.kind,
      position: await this.nextCoursePositionService.execute(course._id as never, sectionId),
    });

    this.courseEvents.lessonCreated({
      _id: lesson._id as never,
      platform: lesson.platform,
      course: lesson.course,
      kind: lesson.kind,
    });

    return lesson;
  }
}
