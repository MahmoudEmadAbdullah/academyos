import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindCourseViewersService } from 'src/domains/events/events/services';
import { FindEntitledAccountsService } from '../../access/services/find-entitled-accounts.service';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../../courses/utils/lesson-ready.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { AnalyticsPeriod, CourseAccess, CourseStatus } from '@academyos/enums';

export interface CoursePerformance {
  course: { _id: string; title: string; slug: string; status: CourseStatus; access: CourseAccess | null };
  lessons: number;
  viewers: number;
  viewersNotEnrolled: number;
  students: number;
  started: number;
  completed: number;
  inProgress: number;
  notStarted: number;
}

@Injectable()
export class GetCoursesPerformanceService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
    private readonly findCourseViewersService: FindCourseViewersService,
  ) {}

  async execute(platformId: string, period: AnalyticsPeriod): Promise<CoursePerformance[]> {
    const platform = new Types.ObjectId(platformId);

    const courses = await this.courseModel
      .find({ platform, deleted: false, ...courseFilter(currentStaffScope(), '_id') })
      .select('title slug status access position createdAt')
      .sort({ position: 1 })
      .lean();
    if (!courses.length) return [];

    const ready = await this.lessonModel
      .find({ platform, course: { $in: courses.map((course) => course._id) }, deleted: false, ...READY_LESSON_FILTER })
      .select('course')
      .lean();

    const lessonsOf = new Map<string, number>();
    for (const lesson of ready) {
      lessonsOf.set(String(lesson.course), (lessonsOf.get(String(lesson.course)) ?? 0) + 1);
    }

    const [progress, entitled, viewers] = await Promise.all([
      this.progressModel.aggregate<{ _id: { course: Types.ObjectId; account: Types.ObjectId }; completed: number }>([
        { $match: { platform, lesson: { $in: ready.map((lesson) => lesson._id) } } },
        {
          $group: {
            _id: { course: '$course', account: '$platformAccount' },
            completed: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
          },
        },
      ]),
      this.findEntitledAccountsService.execute(platformId),
      this.findCourseViewersService.execute(platformId, period),
    ]);

    const startedOf = new Map<string, Map<string, number>>();
    for (const row of progress) {
      const key = String(row._id.course);
      if (!startedOf.has(key)) startedOf.set(key, new Map());
      startedOf.get(key)!.set(String(row._id.account), row.completed);
    }

    return courses.map((course) => {
      const id = String(course._id);
      const lessons = lessonsOf.get(id) ?? 0;
      const started = startedOf.get(id) ?? new Map<string, number>();

      const students = new Set(started.keys());
      if (course.access !== CourseAccess.FREE) {
        for (const account of entitled.all) students.add(account);
        for (const account of entitled.byCourse.get(id) ?? []) students.add(account);
      }

      const completed = lessons ? [...started.values()].filter((count) => count >= lessons).length : 0;
      const seen = (viewers.get(course.slug) ?? []).filter(
        (viewer) => !course.createdAt || viewer.lastViewedAt >= course.createdAt,
      );

      return {
        course: { _id: id, title: course.title, slug: course.slug, status: course.status, access: course.access ?? null },
        lessons,
        viewers: seen.length,
        viewersNotEnrolled: seen.filter((viewer) => !viewer.accounts.some((account) => students.has(account))).length,
        students: students.size,
        started: started.size,
        completed,
        inProgress: started.size - completed,
        notStarted: students.size - started.size,
      };
    });
  }
}
