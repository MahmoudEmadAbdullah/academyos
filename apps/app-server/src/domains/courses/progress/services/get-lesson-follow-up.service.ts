import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindEntitledAccountsService } from '../../access/services/find-entitled-accounts.service';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { LessonDocument } from '../../courses/schemas/lesson.schema';
import { FindLessonService } from '../../courses/services/find-lesson.service';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { CourseAccess, LessonKind } from '@academyos/enums';

const MAX_ROWS = 1000;

export interface LessonFollowUpRow {
  platformAccount: string;
  opened: boolean;
  coverage: number | null;
  completed: boolean;
  completedAt: Date | null;
  lastSeenAt: Date | null;
}

@Injectable()
export class GetLessonFollowUpService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly findLessonService: FindLessonService,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
  ) {}

  async execute(platformId: string, lessonId: string): Promise<{ lesson: LessonDocument; rows: LessonFollowUpRow[] }> {
    const lesson = await this.findLessonService.execute(platformId, lessonId);
    const platform = new Types.ObjectId(platformId);
    const course = await this.courseModel.findOne({ _id: lesson.course, platform }).select('access').lean();

    const [progress, courseLearners] = await Promise.all([
      this.progressModel
        .find({ platform, lesson: lesson._id })
        .select('platformAccount watchedSec durationSec completedAt lastBeatAt updatedAt')
        .limit(MAX_ROWS)
        .lean(),
      course?.access === CourseAccess.PAID
        ? this.findEntitledAccountsService
            .execute(platformId)
            .then((entitled) => [...entitled.all, ...(entitled.byCourse.get(String(lesson.course)) ?? [])])
        : this.progressModel.distinct('platformAccount', { platform, course: lesson.course }).then((ids) => ids.map(String)),
    ]);

    const byAccount = new Map(progress.map((row) => [String(row.platformAccount), row]));
    const ids = [...new Set([...courseLearners, ...byAccount.keys()])].slice(0, MAX_ROWS);
    const video = lesson.kind === LessonKind.VIDEO;

    return {
      lesson,
      rows: ids.map((id) => {
        const row = byAccount.get(id);
        return {
          platformAccount: id,
          opened: Boolean(row),
          coverage: video && row?.durationSec ? Math.min(1, row.watchedSec / row.durationSec) : video && !row ? 0 : null,
          completed: Boolean(row?.completedAt),
          completedAt: row?.completedAt ?? null,
          lastSeenAt: row?.lastBeatAt ?? row?.updatedAt ?? null,
        };
      }),
    };
  }
}
