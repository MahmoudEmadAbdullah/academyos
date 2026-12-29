import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { FindExamService } from '../../exams/services/find-exam.service';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../schemas/exam-attempt.schema';
import { AttemptStatus } from '@academyos/enums';

@Injectable()
export class FindExamAttemptsService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly model: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    input: { page?: number; limit?: number; status?: AttemptStatus } = {},
  ) {
    const exam = await this.findExamService.execute(platformId, examId);

    const query: FilterQuery<ExamAttemptDocument> = {
      exam: exam._id,
      platform: exam.platform,
    };
    if (input.status) query.status = input.status;

    const result = await this.pagination.paginate(this.model, query, {
      page: input.page,
      limit: Math.min(Math.max(input.limit ?? 30, 1), 100),
      sort: '-score startedAt',
      select: '-answers.text',
    });

    return { exam, forms: await this.findExamService.forms(exam), ...result };
  }

  async one(platformId: string, examId: string, attemptId: string) {
    const exam = await this.findExamService.execute(platformId, examId);
    const attempt = await this.model
      .findOne({ _id: attemptId, exam: exam._id, platform: exam.platform })
      .catch(() => null);
    if (!attempt) return null;

    const forms = await this.findExamService.forms(exam);
    return {
      exam,
      attempt,
      form:
        forms.find((form) => String(form._id) === String(attempt.form)) ?? null,
    };
  }
}
