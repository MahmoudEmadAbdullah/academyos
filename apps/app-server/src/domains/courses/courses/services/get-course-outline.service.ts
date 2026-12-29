import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CourseSection, CourseSectionDocument } from '../schemas/course-section.schema';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../utils/lesson-ready.util';

export interface CourseOutline {
  sections: CourseSectionDocument[];
  lessons: LessonDocument[];
}

@Injectable()
export class GetCourseOutlineService {
  constructor(
    @InjectModel(CourseSection.name) private readonly sectionModel: Model<CourseSectionDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
  ) {}

  async execute(course: Types.ObjectId, options: { onlyReady?: boolean } = {}): Promise<CourseOutline> {
    const [sections, lessons] = await Promise.all([
      this.sectionModel.find({ course, deleted: false }).sort({ position: 1 }),
      this.lessonModel
        .find({ course, deleted: false, ...(options.onlyReady ? READY_LESSON_FILTER : {}) })
        .select(options.onlyReady ? '-body' : '')
        .sort({ position: 1 }),
    ]);

    if (!options.onlyReady) return { sections, lessons };

    return { sections: pruneEmptySections(sections, lessons), lessons };
  }
}

function pruneEmptySections(
  sections: CourseSectionDocument[],
  lessons: LessonDocument[],
): CourseSectionDocument[] {
  const filled = new Set(lessons.map((lesson) => String(lesson.section)));

  for (const section of sections) {
    if (section.parent && filled.has(String(section._id))) filled.add(String(section.parent));
  }

  return sections.filter((section) => filled.has(String(section._id)));
}
