import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, PipelineStage, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Course, CourseDocument } from '../schemas/course.schema';
import { FindPlatformCoursesDto } from '../dto/course.dto';
import { READY_LESSON_FILTER } from '../utils/lesson-ready.util';

export interface CourseStats {
  lessons: number;
  readyLessons: number;
  durationSec: number;
}

@Injectable()
export class FindPlatformCoursesService {
  constructor(
    @InjectModel(Course.name) private readonly model: Model<CourseDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(platformId: string, input: FindPlatformCoursesDto) {
    const match: FilterQuery<CourseDocument> = {
      platform: new Types.ObjectId(platformId),
      deleted: false,
    };

    if (input.status) match.status = input.status;
    const scope = currentStaffScope();
    if (scope) match.$and = [courseFilter(scope, '_id')];

    const toIds = (ids: string[]) => ids.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (input.categories?.in) match.categories = { $in: toIds(input.categories.in) };
    else if (input.categories?.notIn) match.categories = { $nin: toIds(input.categories.notIn) };

    const search = input.search?.trim();
    if (search) {
      const regex = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      match.$or = [{ title: regex }, { slug: regex }];
    }

    const limit = Math.min(Math.max(input.limit ?? 24, 1), 100);
    const page = Math.max(input.page ?? 1, 1);

    const selected = (input.selected ?? [])
      .filter((id) => Types.ObjectId.isValid(id))
      .slice(0, 100)
      .map((id) => new Types.ObjectId(id));
    if (selected.length) match._id = { $nin: selected };

    const [rows, total, pinned] = await Promise.all([
      this.model
        .aggregate([
          { $match: match },
          { $sort: input.recent ? { updatedAt: -1 } : { position: 1, createdAt: -1 } },
          { $skip: (page - 1) * limit },
          { $limit: limit },
          ...withCourseStats(),
        ])
        .exec(),
      this.model.countDocuments(match),
      selected.length && page === 1
        ? this.model
            .aggregate([
              { $match: { _id: { $in: selected }, platform: match.platform, deleted: false, ...(scope ? { $and: [courseFilter(scope, '_id')] } : {}) } },
              ...withCourseStats(),
            ])
            .exec()
        : Promise.resolve([]),
    ]);

    const order = new Map(selected.map((id, index) => [String(id), index]));
    pinned.sort((a, b) => (order.get(String(a._id)) ?? 0) - (order.get(String(b._id)) ?? 0));

    return {
      data: [...pinned, ...rows],
      pagination: this.pagination.buildMeta(total + pinned.length, page, limit),
    };
  }
}

export function withCourseStats(onlyReady = false): PipelineStage[] {
  return [
    {
      $lookup: {
        from: 'lessons',
        let: { course: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$course', '$$course'] }, deleted: false } },
          ...(onlyReady ? [{ $match: READY_LESSON_FILTER }] : []),
          {
            $group: {
              _id: null,
              lessons: { $sum: 1 },
              readyLessons: {
                $sum: {
                  $cond: [
                    {
                      $or: [
                        { $and: [{ $eq: ['$kind', 'text'] }, { $gt: [{ $strLenCP: { $trim: { input: { $ifNull: ['$body', ''] } } } }, 0] }] },
                        { $and: [{ $ne: ['$kind', 'text'] }, { $ne: [{ $ifNull: ['$media', null] }, null] }] },
                      ],
                    },
                    1,
                    0,
                  ],
                },
              },
              durationSec: { $sum: { $ifNull: ['$durationSec', 0] } },
            },
          },
        ],
        as: 'statsDoc',
      },
    },
    {
      $addFields: {
        stats: {
          $ifNull: [
            { $first: '$statsDoc' },
            { lessons: 0, readyLessons: 0, durationSec: 0 },
          ],
        },
      },
    },
    { $project: { statsDoc: 0 } },
  ];
}
