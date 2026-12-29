import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { PaginationHelperService } from 'src/shared/helpers/services';
import {
  ExamAttempt,
  ExamAttemptDocument,
  AttemptAnswer,
} from '../../attempts/schemas/exam-attempt.schema';
import { FormQuestion } from '../../exams/schemas/exam-form.schema';
import { FindExamService } from '../../exams/services/find-exam.service';
import { AttemptStatus, QuestionType } from '@academyos/enums';

export interface EssayQueueRow {
  source: string;
  question: FormQuestion;
  answers: number;
  ungraded: number;
  review: number;
}

export type GradingFilter = 'todo' | 'all';

@Injectable()
export class FindGradingQueueService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
    private readonly pagination: PaginationHelperService,
  ) {}

  async execute(platformId: string, examId: string): Promise<EssayQueueRow[]> {
    const exam = await this.findExamService.execute(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    const sourceOf = new Map<string, string>();
    const rows = new Map<string, EssayQueueRow>();
    for (const form of forms) {
      for (const question of form.questions) {
        if (question.type !== QuestionType.ESSAY) continue;
        const source = String(question.source);
        sourceOf.set(String(question._id), source);
        if (!rows.has(source))
          rows.set(source, {
            source,
            question,
            answers: 0,
            ungraded: 0,
            review: 0,
          });
      }
    }
    if (!rows.size) return [];

    const counts = await this.attemptModel.aggregate<{
      _id: Types.ObjectId;
      answers: number;
      ungraded: number;
      review: number;
    }>([
      {
        $match: { exam: exam._id, status: { $ne: AttemptStatus.IN_PROGRESS } },
      },
      { $unwind: '$answers' },
      {
        $match: {
          'answers.question': {
            $in: [...sourceOf.keys()].map((id) => new Types.ObjectId(id)),
          },
        },
      },
      {
        $group: {
          _id: '$answers.question',
          answers: { $sum: 1 },
          ungraded: {
            $sum: { $cond: [{ $eq: ['$answers.score', null] }, 1, 0] },
          },
          review: { $sum: { $cond: ['$answers.needsReview', 1, 0] } },
        },
      },
    ]);

    for (const count of counts) {
      const row = rows.get(sourceOf.get(String(count._id)) ?? '');
      if (!row) continue;
      row.answers += count.answers;
      row.ungraded += count.ungraded;
      row.review += count.review;
    }

    return [...rows.values()];
  }

  async answers(
    platformId: string,
    examId: string,
    source: string,
    input: { page?: number; limit?: number; filter?: GradingFilter } = {},
  ) {
    const exam = await this.findExamService.execute(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    const questions = forms.flatMap((form) =>
      form.questions.filter((question) => String(question.source) === source),
    );
    if (!questions.length || questions[0].type !== QuestionType.ESSAY)
      throw new NotFoundException('السؤال غير موجود في الامتحان');

    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(Math.max(Math.floor(input.limit ?? 20), 1), 50);

    const pipeline: PipelineStage[] = [
      {
        $match: { exam: exam._id, status: { $ne: AttemptStatus.IN_PROGRESS } },
      },
      { $unwind: '$answers' },
      {
        $match: {
          'answers.question': {
            $in: questions.map((question) => question._id),
          },
        },
      },
    ];
    if (input.filter !== 'all') {
      pipeline.push({
        $match: {
          $or: [{ 'answers.score': null }, { 'answers.needsReview': true }],
        },
      });
    }

    const [result] = await this.attemptModel.aggregate<{
      rows: Array<{
        _id: Types.ObjectId;
        platformAccount: Types.ObjectId;
        answers: AttemptAnswer;
      }>;
      total: Array<{ count: number }>;
    }>([
      ...pipeline,
      {
        $facet: {
          rows: [
            {
              $addFields: {
                rank: {
                  $cond: [
                    { $eq: ['$answers.score', null] },
                    0,
                    { $cond: ['$answers.needsReview', 1, 2] },
                  ],
                },
              },
            },
            { $sort: { rank: 1, 'answers.confidence': 1, _id: 1 } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { platformAccount: 1, answers: 1 } },
          ],
          total: [{ $count: 'count' }],
        },
      },
    ]);

    return {
      question: questions[0],
      rows: (result?.rows ?? []).map((row) => ({
        attempt: String(row._id),
        platformAccount: String(row.platformAccount),
        answer: row.answers,
      })),
      pagination: this.pagination.buildMeta(
        result?.total[0]?.count ?? 0,
        page,
        limit,
      ),
    };
  }
}
