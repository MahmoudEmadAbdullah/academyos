import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import {
  AttemptAnswer,
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { FormQuestion } from '../../exams/schemas/exam-form.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import { FindPaperExamService } from './find-paper-exam.service';
import { PaperMarkStatus } from '@academyos/enums';

export interface PaperMarkRow {
  attempt: string;
  platformAccount: string;
  number: number;
  question: FormQuestion;
  answer: AttemptAnswer;
}

@Injectable()
export class FindPaperMarksQueueService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findExamService: FindExamService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    input: { page?: number; limit?: number } = {},
  ) {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    const forms = await this.findExamService.forms(exam);
    const questionOf = new Map<
      string,
      { question: FormQuestion; number: number }
    >();
    for (const form of forms)
      form.questions.forEach((question, i) =>
        questionOf.set(String(question._id), { question, number: i + 1 }),
      );

    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(Math.max(Math.floor(input.limit ?? 30), 1), 100);

    const [result] = await this.attemptModel.aggregate<{
      rows: Array<{
        _id: Types.ObjectId;
        platformAccount: Types.ObjectId;
        answers: AttemptAnswer;
      }>;
      total: Array<{ count: number }>;
    }>([
      { $match: { exam: exam._id } },
      { $unwind: '$answers' },
      {
        $match: {
          'answers.needsReview': true,
          'answers.mark': {
            $in: [PaperMarkStatus.MULTIPLE, PaperMarkStatus.UNCLEAR],
          },
        },
      },
      {
        $facet: {
          rows: [
            { $sort: { _id: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { platformAccount: 1, answers: 1 } },
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);

    const rows: PaperMarkRow[] = [];
    for (const row of result?.rows ?? []) {
      const found = questionOf.get(String(row.answers.question));
      if (!found) continue;
      rows.push({
        attempt: String(row._id),
        platformAccount: String(row.platformAccount),
        number: found.number,
        question: found.question,
        answer: row.answers,
      });
    }

    return {
      rows,
      pagination: this.pagination.buildMeta(
        result?.total[0]?.count ?? 0,
        page,
        limit,
      ),
    };
  }
}
