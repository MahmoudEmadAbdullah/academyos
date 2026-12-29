import {
  courseFilter,
  currentStaffScope,
} from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from '../schemas/exam.schema';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { AttemptStatus, ExamKind } from '@academyos/enums';

export interface ExamCounts {
  forms: number;
  questions: number;
  totalScore: number;
  started: number;
  submitted: number;
  graded: number;
  toReview: number;
}

export interface ExamSummary {
  exam: ExamDocument;
  counts: ExamCounts;
}

@Injectable()
export class FindExamsService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
  ) {}

  async execute(
    platformId: string,
    only?: string,
    filter: { kind?: ExamKind | null; lesson?: string | null } = {},
  ): Promise<ExamSummary[]> {
    const platform = new Types.ObjectId(platformId);

    const exams = await this.examModel
      .find({
        platform,
        deleted: false,
        ...courseFilter(currentStaffScope()),
        ...(only && Types.ObjectId.isValid(only)
          ? { _id: new Types.ObjectId(only) }
          : {}),
        ...(filter.kind === ExamKind.HOMEWORK
          ? { kind: ExamKind.HOMEWORK }
          : filter.kind === ExamKind.EXAM
            ? { kind: { $ne: ExamKind.HOMEWORK } }
            : {}),
        ...(filter.lesson && Types.ObjectId.isValid(filter.lesson)
          ? { lesson: new Types.ObjectId(filter.lesson) }
          : {}),
      })
      .sort({ createdAt: -1 })
      .limit(200);
    if (!exams.length) return [];

    const ids = exams.map((exam) => exam._id);

    const [forms, attempts] = await Promise.all([
      this.formModel.aggregate<{
        _id: Types.ObjectId;
        forms: number;
        questions: number;
        totalScore: number;
      }>([
        { $match: { exam: { $in: ids } } },
        { $sort: { index: 1 } },
        {
          $group: {
            _id: '$exam',
            forms: { $sum: 1 },
            questions: { $first: { $size: '$questions' } },
            totalScore: { $first: { $sum: '$questions.score' } },
          },
        },
      ]),
      this.attemptModel.aggregate<{
        _id: Types.ObjectId;
        started: number;
        submitted: number;
        graded: number;
        toReview: number;
      }>([
        { $match: { exam: { $in: ids } } },
        {
          $group: {
            _id: '$exam',
            started: { $sum: 1 },
            submitted: {
              $sum: {
                $cond: [{ $ne: ['$status', AttemptStatus.IN_PROGRESS] }, 1, 0],
              },
            },
            graded: {
              $sum: {
                $cond: [{ $eq: ['$status', AttemptStatus.GRADED] }, 1, 0],
              },
            },
            toReview: {
              $sum: {
                $cond: [
                  { $eq: ['$status', AttemptStatus.SUBMITTED] },
                  {
                    $size: {
                      $filter: {
                        input: '$answers',
                        cond: {
                          $or: [
                            { $eq: ['$$this.score', null] },
                            { $eq: ['$$this.needsReview', true] },
                          ],
                        },
                      },
                    },
                  },
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const formsOf = new Map(forms.map((row) => [String(row._id), row]));
    const attemptsOf = new Map(attempts.map((row) => [String(row._id), row]));

    return exams.map((exam) => {
      const form = formsOf.get(String(exam._id));
      const attempt = attemptsOf.get(String(exam._id));
      return {
        exam,
        counts: {
          forms: form?.forms ?? 0,
          questions: form?.questions ?? 0,
          totalScore: form?.totalScore ?? 0,
          started: attempt?.started ?? 0,
          submitted: attempt?.submitted ?? 0,
          graded: attempt?.graded ?? 0,
          toReview: attempt?.toReview ?? 0,
        },
      };
    });
  }
}
