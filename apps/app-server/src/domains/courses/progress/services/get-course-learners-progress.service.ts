import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationHelperService, PaginationInfo } from 'src/shared/helpers/services';
import { FindPlatformCourseService } from '../../courses/services/find-platform-course.service';
import { GetCourseOutlineService } from '../../courses/services/get-course-outline.service';
import { CourseDocument } from '../../courses/schemas/course.schema';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { LessonKind } from '@academyos/enums';

export interface LessonEngagement {
  _id: string;
  title: string;
  kind: LessonKind;
  started: number;
  completed: number;
  averagePercent: number | null;
}

export interface LearnerLessonCell {
  lesson: string;
  percent: number;
  completed: boolean;
}

export interface LearnerProgress {
  platformAccount: string;
  completedLessons: number;
  lastActivityAt: Date | null;
  cells: LearnerLessonCell[];
}

export interface CourseLearnersProgress {
  course: CourseDocument;
  lessons: LessonEngagement[];
  learners: LearnerProgress[];
  pagination: PaginationInfo;
}

const MAX_LIMIT = 50;

const percentOf = (row: { completedAt: Date | null; watchedSec: number; durationSec: number }): number => {
  if (row.completedAt) return 100;
  if (!row.durationSec) return 0;
  return Math.min(99, Math.round((row.watchedSec / row.durationSec) * 100));
};

@Injectable()
export class GetCourseLearnersProgressService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly getCourseOutlineService: GetCourseOutlineService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(
    platformId: string,
    courseId: string,
    options: { page?: number; limit?: number } = {},
  ): Promise<CourseLearnersProgress> {
    const platform = new Types.ObjectId(platformId);
    const course = await this.findPlatformCourseService.execute(platformId, courseId);
    const courseOid = course._id as Types.ObjectId;

    const page = Math.max(1, Math.floor(options.page ?? 1));
    const limit = Math.min(Math.max(Math.floor(options.limit ?? 20), 1), MAX_LIMIT);

    const outline = await this.getCourseOutlineService.execute(courseOid, { onlyReady: true });
    const lessons = inReadingOrder(outline.sections, outline.lessons);
    const lessonIds = lessons.map((lesson) => lesson._id as Types.ObjectId);

    const scope = { platform, course: courseOid, lesson: { $in: lessonIds } };

    const [perLesson, perLearner] = await Promise.all([
      this.progressModel.aggregate<{ _id: Types.ObjectId; started: number; completed: number; ratio: number }>([
        { $match: scope },
        {
          $group: {
            _id: '$lesson',
            started: { $sum: 1 },
            completed: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
            ratio: {
              $avg: {
                $cond: [
                  { $ne: ['$completedAt', null] },
                  1,
                  {
                    $cond: [
                      { $gt: ['$durationSec', 0] },
                      { $min: [0.99, { $divide: ['$watchedSec', '$durationSec'] }] },
                      0,
                    ],
                  },
                ],
              },
            },
          },
        },
      ]),
      this.progressModel.aggregate<{
        rows: Array<{ _id: Types.ObjectId; completedLessons: number; lastActivityAt: Date | null }>;
        total: Array<{ count: number }>;
      }>([
        { $match: scope },
        {
          $group: {
            _id: '$platformAccount',
            completedLessons: { $sum: { $cond: [{ $ne: ['$completedAt', null] }, 1, 0] } },
            lastActivityAt: { $max: '$updatedAt' },
          },
        },
        {
          $facet: {
            rows: [{ $sort: { lastActivityAt: -1, _id: 1 } }, { $skip: (page - 1) * limit }, { $limit: limit }],
            total: [{ $count: 'count' }],
          },
        },
      ]),
    ]);

    const learnerRows = perLearner[0]?.rows ?? [];
    const cellRows = learnerRows.length
      ? await this.progressModel
          .find({ ...scope, platformAccount: { $in: learnerRows.map((row) => row._id) } })
          .select('platformAccount lesson watchedSec durationSec completedAt')
          .lean()
      : [];

    const cellsOf = new Map<string, LearnerLessonCell[]>();
    for (const row of cellRows) {
      const key = String(row.platformAccount);
      if (!cellsOf.has(key)) cellsOf.set(key, []);
      cellsOf.get(key)!.push({ lesson: String(row.lesson), percent: percentOf(row), completed: Boolean(row.completedAt) });
    }

    const statsOf = new Map(perLesson.map((row) => [String(row._id), row]));

    return {
      course,
      lessons: lessons.map((lesson) => {
        const stats = statsOf.get(String(lesson._id));
        return {
          _id: String(lesson._id),
          title: lesson.title,
          kind: lesson.kind,
          started: stats?.started ?? 0,
          completed: stats?.completed ?? 0,
          averagePercent: stats ? Math.round(stats.ratio * 100) : null,
        };
      }),
      learners: learnerRows.map((row) => ({
        platformAccount: String(row._id),
        completedLessons: row.completedLessons,
        lastActivityAt: row.lastActivityAt ?? null,
        cells: cellsOf.get(String(row._id)) ?? [],
      })),
      pagination: this.pagination.buildMeta(perLearner[0]?.total[0]?.count ?? 0, page, limit),
    };
  }
}

interface Positioned {
  _id: unknown;
  position: number;
}

function inReadingOrder<S extends Positioned & { parent: unknown }, L extends Positioned & { section: unknown }>(
  sections: S[],
  lessons: L[],
): L[] {
  const key = (value: unknown): string | null => (value ? String(value) : null);
  const ordered: L[] = [];

  const visit = (parent: string | null) => {
    const items: Array<{ position: number; section?: S; lesson?: L }> = [
      ...sections.filter((item) => key(item.parent) === parent).map((section) => ({ position: section.position, section })),
      ...lessons.filter((item) => key(item.section) === parent).map((lesson) => ({ position: lesson.position, lesson })),
    ].sort((a, b) => a.position - b.position);

    for (const item of items) {
      if (item.lesson) ordered.push(item.lesson);
      else if (item.section) visit(String(item.section._id));
    }
  };
  visit(null);

  const placed = new Set(ordered);
  return [...ordered, ...lessons.filter((lesson) => !placed.has(lesson))];
}
