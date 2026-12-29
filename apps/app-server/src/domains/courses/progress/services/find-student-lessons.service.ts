import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { FindAccessibleCoursesService } from '../../access/services/find-accessible-courses.service';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../../courses/utils/lesson-ready.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { LessonKind } from '@academyos/enums';

export interface StudentLessonRow {
  lesson: string;
  title: string;
  kind: LessonKind;
  opened: boolean;
  coverage: number | null;
  completed: boolean;
  homework: boolean;
}

export interface StudentCourseLessons {
  course: string;
  title: string;
  completed: number;
  total: number;
  lessons: StudentLessonRow[];
}

@Injectable()
export class FindStudentLessonsService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly findAccessibleCoursesService: FindAccessibleCoursesService,
  ) {}

  async execute(platformId: string, accountId: string): Promise<StudentCourseLessons[]> {
    const platform = new Types.ObjectId(platformId);
    const account = new Types.ObjectId(accountId);
    const [progress, accessible] = await Promise.all([
      this.progressModel.find({ platform, platformAccount: account }).select('course lesson watchedSec durationSec completedAt').lean(),
      this.findAccessibleCoursesService.execute(platformId, accountId),
    ]);
    const courseIds = [...new Set([...progress.map((row) => String(row.course)), ...accessible.map((row) => String(row.course._id))])];
    if (!courseIds.length) return [];

    const [courses, lessons] = await Promise.all([
      this.courseModel
        .find({ _id: { $in: courseIds.map((id) => new Types.ObjectId(id)) }, platform, deleted: false, ...courseFilter(currentStaffScope(), '_id') })
        .select('title')
        .lean(),
      this.lessonModel
        .find({ course: { $in: courseIds.map((id) => new Types.ObjectId(id)) }, deleted: false, ...READY_LESSON_FILTER })
        .select('course title kind position homework')
        .sort({ position: 1 })
        .lean(),
    ]);
    const byLesson = new Map(progress.map((row) => [String(row.lesson), row]));

    return courses.map((course) => {
      const rows = lessons
        .filter((lesson) => String(lesson.course) === String(course._id))
        .map((lesson): StudentLessonRow => {
          const row = byLesson.get(String(lesson._id));
          const video = lesson.kind === LessonKind.VIDEO;
          return {
            lesson: String(lesson._id),
            title: lesson.title,
            kind: lesson.kind,
            opened: Boolean(row),
            coverage: !video ? null : row?.durationSec ? Math.min(1, row.watchedSec / row.durationSec) : 0,
            completed: Boolean(row?.completedAt),
            homework: Boolean(lesson.homework),
          };
        });
      return { course: String(course._id), title: course.title, completed: rows.filter((row) => row.completed).length, total: rows.length, lessons: rows };
    });
  }
}
