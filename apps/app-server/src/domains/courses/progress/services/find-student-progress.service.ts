import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../../courses/utils/lesson-ready.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';

export interface StudentCourseProgress {
  course: CourseDocument;
  total: number;
  completed: number;
  ratio: number;
  finished: boolean;
  lastActivityAt: Date | null;
}

@Injectable()
export class FindStudentProgressService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string, platformAccountId: string): Promise<StudentCourseProgress[]> {
    const platform = new Types.ObjectId(platformId);

    const rows = await this.progressModel
      .find({ platform, platformAccount: new Types.ObjectId(platformAccountId) })
      .select('course lesson completedAt updatedAt');
    if (!rows.length) return [];

    const courseIds = [...new Set(rows.map((row) => String(row.course)))].map((id) => new Types.ObjectId(id));

    const [courses, readyByCourse] = await Promise.all([
      this.courseModel.find({ _id: { $in: courseIds }, platform, deleted: false }),
      this.lessonModel.aggregate<{ _id: Types.ObjectId; lessons: Types.ObjectId[] }>([
        { $match: { course: { $in: courseIds }, deleted: false, ...READY_LESSON_FILTER } },
        { $group: { _id: '$course', lessons: { $addToSet: '$_id' } } },
      ]),
    ]);

    const readyOf = new Map(readyByCourse.map((row) => [String(row._id), new Set(row.lessons.map(String))]));

    return courses
      .map((course) => {
        const ready = readyOf.get(String(course._id)) ?? new Set<string>();
        const mine = rows.filter((row) => String(row.course) === String(course._id));

        const completed = mine.filter((row) => row.completedAt && ready.has(String(row.lesson))).length;
        const total = ready.size;
        const lastActivityAt = mine.reduce<Date | null>(
          (latest, row) => (row.updatedAt && (!latest || row.updatedAt > latest) ? row.updatedAt : latest),
          null,
        );

        return {
          course,
          total,
          completed,
          ratio: total ? completed / total : 0,
          finished: total > 0 && completed >= total,
          lastActivityAt,
        };
      })
      .sort((a, b) => (b.lastActivityAt?.getTime() ?? 0) - (a.lastActivityAt?.getTime() ?? 0));
  }
}
