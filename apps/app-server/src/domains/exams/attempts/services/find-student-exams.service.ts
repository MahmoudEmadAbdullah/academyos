import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../schemas/exam-attempt.schema';
import { CheckExamAccessService } from './check-exam-access.service';
import { ExamDelivery, ExamStatus } from '@academyos/enums';

export interface StudentExamRow {
  exam: ExamDocument;
  attempt: ExamAttemptDocument | null;
}

@Injectable()
export class FindStudentExamsService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly checkExamAccessService: CheckExamAccessService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    courseId?: string | null,
  ): Promise<StudentExamRow[]> {
    const platform = new Types.ObjectId(platformId);

    const [exams, attempts] = await Promise.all([
      this.examModel
        .find({
          platform,
          deleted: false,
          status: { $ne: ExamStatus.DRAFT },
          ...(courseId ? { course: new Types.ObjectId(courseId) } : {}),
        })
        .sort({ opensAt: -1 })
        .limit(200),
      this.attemptModel
        .find({
          platform,
          platformAccount: new Types.ObjectId(platformAccountId),
        })
        .select('-answers'),
    ]);

    const attemptOf = new Map(
      attempts.map((attempt) => [String(attempt.exam), attempt]),
    );
    const allowed = new Set(
      (
        await this.checkExamAccessService.filter(
          platformId,
          platformAccountId,
          exams,
        )
      ).map((exam) => String(exam._id)),
    );

    return exams
      .filter(
        (exam) =>
          attemptOf.has(String(exam._id)) ||
          (allowed.has(String(exam._id)) &&
            exam.delivery !== ExamDelivery.PAPER),
      )
      .map((exam) => ({
        exam,
        attempt: attemptOf.get(String(exam._id)) ?? null,
      }));
  }
}
