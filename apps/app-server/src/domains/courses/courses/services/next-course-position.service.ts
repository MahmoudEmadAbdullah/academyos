import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';

@Injectable()
export class NextCoursePositionService {
  constructor(
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
  ) {}

  async execute(course: Types.ObjectId, parent: Types.ObjectId | null): Promise<number> {
    const [section, lesson] = await Promise.all([
      this.sectionModel
        .findOne({ course, parent, deleted: false })
        .sort({ position: -1 })
        .select('position')
        .lean(),
      this.lessonModel
        .findOne({ course, section: parent, deleted: false })
        .sort({ position: -1 })
        .select('position')
        .lean(),
    ]);

    return Math.max(section?.position ?? -1, lesson?.position ?? -1) + 1;
  }
}
