import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { VIEW_BUCKETS } from 'src/shared/constants';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { activeCheckpoints } from '../../courses/utils/lesson-checkpoints.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { LessonHeat, buildLessonHeat } from '../utils/watch-heat.util';
import { LessonKind } from '@academyos/enums';

export interface LessonHeatmap extends LessonHeat {
  lesson: { _id: string; title: string };
  checkpoints: { atSec: number; question: string }[];
  sampled: boolean;
}

const BUCKETS = VIEW_BUCKETS;

const MAX_ROWS = 5000;

@Injectable()
export class GetLessonHeatmapService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
  ) {}

  async execute(platformId: string, lessonId: string): Promise<LessonHeatmap> {
    const platform = new Types.ObjectId(platformId);

    const lesson = Types.ObjectId.isValid(lessonId)
      ? await this.lessonModel
          .findOne({ _id: new Types.ObjectId(lessonId), platform, deleted: false })
          .select('title kind checkpoints course')
      : null;
    if (!lesson || lesson.kind !== LessonKind.VIDEO || !inScope(currentStaffScope(), lesson.course)) throw new NotFoundException('الدرس غير موجود');

    const rows = await this.progressModel
      .find({ platform, lesson: lesson._id, watchedSec: { $gt: 0 } })
      .sort({ updatedAt: -1 })
      .limit(MAX_ROWS + 1)
      .select('watched durationSec lastPositionSec completedAt views')
      .lean();

    const heat = buildLessonHeat(
      rows.slice(0, MAX_ROWS).map((row) => ({
        watched: row.watched ?? [],
        durationSec: row.durationSec,
        lastPositionSec: row.lastPositionSec ?? 0,
        completed: Boolean(row.completedAt),
        views: row.views ?? [],
      })),
      BUCKETS,
    );

    return {
      ...heat,
      lesson: { _id: String(lesson._id), title: lesson.title },
      checkpoints: heat.durationSec
        ? activeCheckpoints(lesson.checkpoints, heat.durationSec).map((row) => ({ atSec: row.atSec, question: row.question }))
        : [],
      sampled: rows.length > MAX_ROWS,
    };
  }
}
