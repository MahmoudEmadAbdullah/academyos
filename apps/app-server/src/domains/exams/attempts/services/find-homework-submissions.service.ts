import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindExamService } from '../../exams/services/find-exam.service';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../schemas/exam-attempt.schema';
import { AttemptStatus } from '@academyos/enums';

export interface HomeworkSubmission {
  status: AttemptStatus;
  score: number | null;
  maxScore: number | null;
  startedAt: Date | null;
  submittedAt: Date | null;
}

@Injectable()
export class FindHomeworkSubmissionsService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly model: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
  ): Promise<Map<string, HomeworkSubmission>> {
    const exam = await this.findExamService.execute(platformId, examId);
    const rows = await this.model
      .find({ exam: exam._id, platform: new Types.ObjectId(platformId) })
      .select('platformAccount status score maxScore startedAt submittedAt')
      .lean();
    return new Map(
      rows.map((row) => [
        String(row.platformAccount),
        {
          status: row.status,
          score:
            row.status === AttemptStatus.IN_PROGRESS
              ? null
              : (row.score ?? null),
          maxScore: row.maxScore ?? null,
          startedAt: row.startedAt ?? null,
          submittedAt: row.submittedAt ?? null,
        },
      ]),
    );
  }
}
