import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CHECKPOINT_REPORT_LIMIT } from 'src/shared/constants';
import { LessonDocument } from '../../courses/schemas/lesson.schema';
import { FindLessonService } from '../../courses/services/find-lesson.service';
import { CheckpointAnswer, LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';

export interface StudentCheckpointAnswers {
  student: { _id: string; name: string; phone: string | null };
  answers: CheckpointAnswer[];
  lastActivityAt: Date | null;
}

interface StudentRef {
  _id: Types.ObjectId;
  displayName?: string | null;
  phone?: string | null;
  account?: { fullname?: string } | null;
}

@Injectable()
export class FindLessonCheckpointAnswersService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    private readonly findLessonService: FindLessonService,
  ) {}

  async execute(
    platformId: string,
    lessonId: string,
  ): Promise<{ lesson: LessonDocument; students: StudentCheckpointAnswers[] }> {
    const lesson = await this.findLessonService.execute(platformId, lessonId);
    const current = new Set((lesson.checkpoints ?? []).map((row) => String(row._id)));
    if (!current.size) return { lesson, students: [] };

    const rows = await this.progressModel
      .find({
        platform: new Types.ObjectId(platformId),
        lesson: lesson._id,
        'checkpoints.0': { $exists: true },
      })
      .sort({ updatedAt: -1 })
      .limit(CHECKPOINT_REPORT_LIMIT)
      .select('platformAccount checkpoints updatedAt')
      .populate({
        path: 'platformAccount',
        select: 'displayName phone account',
        populate: { path: 'account', select: 'fullname' },
      })
      .lean();

    const students = rows
      .map((row): StudentCheckpointAnswers | null => {
        const student = row.platformAccount as unknown as StudentRef | null;
        const answers = (row.checkpoints ?? []).filter((item) => current.has(String(item.checkpoint)));
        if (!student?._id || !answers.length) return null;

        return {
          student: {
            _id: String(student._id),
            name: student.displayName?.trim() || student.account?.fullname || '—',
            phone: student.phone ?? null,
          },
          answers,
          lastActivityAt: row.updatedAt ?? null,
        };
      })
      .filter((row): row is StudentCheckpointAnswers => row !== null);

    return { lesson, students };
  }
}
