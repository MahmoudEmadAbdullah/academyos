import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Course, CourseDocument } from '../schemas/course.schema';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { FindPlatformCourseService } from './find-platform-course.service';

@Injectable()
export class DeleteCourseService {
  private readonly logger = new Logger(DeleteCourseService.name);

  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
  ) {}

  async execute(platformId: string, id: string): Promise<CourseDocument> {
    const course = await this.findPlatformCourseService.execute(platformId, id);

    await this.courseModel.updateOne({ _id: course._id }, { $set: { deleted: true } });
    await Promise.all([
      this.sectionModel.updateMany({ course: course._id, deleted: false }, { $set: { deleted: true } }),
      this.lessonModel.updateMany({ course: course._id, deleted: false }, { $set: { deleted: true } }),
    ]);

    this.logger.log(`course deleted · platform=${platformId} course=${String(course._id)}`);

    course.deleted = true;
    return course;
  }
}
