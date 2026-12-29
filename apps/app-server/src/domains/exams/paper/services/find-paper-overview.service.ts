import {
  courseFilter,
  currentStaffScope,
} from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EXAM_FOLLOW_UP_BELOW } from 'src/shared/constants';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  PaperLooseSheet,
  PaperLooseSheetDocument,
} from '../schemas/paper-loose-sheet.schema';
import { PaperSheet, PaperSheetDocument } from '../schemas/paper-sheet.schema';
import { AttemptStatus, ExamDelivery, ExamStatus, PaperMarkStatus } from '@academyos/enums';

export interface PaperExamOverview {
  exam: ExamDocument;
  printed: number;
  received: number;
  graded: number;
  average: number | null;
  below: number;
  marksToReview: number;
  essaysToGrade: number;
  unassigned: number;
}

const MARKS_TO_REVIEW = {
  $size: {
    $filter: {
      input: '$answers',
      cond: {
        $and: [
          '$$this.needsReview',
          {
            $in: [
              '$$this.mark',
              [PaperMarkStatus.MULTIPLE, PaperMarkStatus.UNCLEAR],
            ],
          },
        ],
      },
    },
  },
};

const ESSAYS_TO_GRADE = {
  $size: {
    $filter: {
      input: '$answers',
      cond: {
        $and: [
          { $eq: [{ $type: '$$this.crop' }, 'string'] },
          { $eq: ['$$this.mark', null] },
          { $or: [{ $eq: ['$$this.score', null] }, '$$this.needsReview'] },
        ],
      },
    },
  },
};

const UNASSIGNED_LOOSE = { assignedTo: null, read: { $ne: null } };

@Injectable()
export class FindPaperOverviewService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(PaperSheet.name)
    private readonly sheetModel: Model<PaperSheetDocument>,
    @InjectModel(PaperLooseSheet.name)
    private readonly looseModel: Model<PaperLooseSheetDocument>,
  ) {}

  async execute(platformId: string): Promise<PaperExamOverview[]> {
    const platform = new Types.ObjectId(platformId);
    const exams = await this.examModel
      .find({
        platform,
        deleted: false,
        delivery: ExamDelivery.PAPER,
        status: { $ne: ExamStatus.DRAFT },
        ...courseFilter(currentStaffScope()),
      })
      .sort({ createdAt: -1 })
      .limit(100);
    if (!exams.length) return [];
    const ids = exams.map((exam) => exam._id);

    const [attempts, printed, loose] = await Promise.all([
      this.attemptModel.aggregate<{
        _id: Types.ObjectId;
        received: number;
        graded: number;
        ratios: number[];
        marks: number;
        essays: number;
      }>([
        { $match: { platform, exam: { $in: ids } } },
        {
          $project: {
            exam: 1,
            graded: {
              $cond: [{ $eq: ['$status', AttemptStatus.GRADED] }, 1, 0],
            },
            ratio: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$status', AttemptStatus.GRADED] },
                    { $gt: ['$maxScore', 0] },
                  ],
                },
                { $divide: ['$score', '$maxScore'] },
                null,
              ],
            },
            marks: MARKS_TO_REVIEW,
            essays: ESSAYS_TO_GRADE,
          },
        },
        {
          $group: {
            _id: '$exam',
            received: { $sum: 1 },
            graded: { $sum: '$graded' },
            ratios: { $push: '$ratio' },
            marks: { $sum: '$marks' },
            essays: { $sum: '$essays' },
          },
        },
      ]),
      this.sheetModel.aggregate<{ _id: Types.ObjectId; accounts: number }>([
        { $match: { exam: { $in: ids } } },
        { $group: { _id: { exam: '$exam', account: '$platformAccount' } } },
        { $group: { _id: '$_id.exam', accounts: { $sum: 1 } } },
      ]),
      this.looseModel.aggregate<{ _id: Types.ObjectId; copies: number }>([
        { $match: { exam: { $in: ids }, ...UNASSIGNED_LOOSE } },
        { $group: { _id: { exam: '$exam', copy: '$copy' } } },
        { $group: { _id: '$_id.exam', copies: { $sum: 1 } } },
      ]),
    ]);

    const attemptsOf = new Map(attempts.map((row) => [String(row._id), row]));
    const printedOf = new Map(
      printed.map((row) => [String(row._id), row.accounts]),
    );
    const looseOf = new Map(loose.map((row) => [String(row._id), row.copies]));

    return exams.map((exam) => {
      const row = attemptsOf.get(String(exam._id));
      const ratios = (row?.ratios ?? []).filter(
        (value): value is number => typeof value === 'number',
      );
      return {
        exam,
        printed: printedOf.get(String(exam._id)) ?? 0,
        received: row?.received ?? 0,
        graded: row?.graded ?? 0,
        average: ratios.length
          ? ratios.reduce((sum, value) => sum + value, 0) / ratios.length
          : null,
        below: ratios.filter((value) => value < EXAM_FOLLOW_UP_BELOW).length,
        marksToReview: row?.marks ?? 0,
        essaysToGrade: row?.essays ?? 0,
        unassigned: looseOf.get(String(exam._id)) ?? 0,
      };
    });
  }

  async pending(platformId: string): Promise<number> {
    const platform = new Types.ObjectId(platformId);
    const exams = await this.examModel
      .find({
        platform,
        deleted: false,
        delivery: ExamDelivery.PAPER,
        status: { $ne: ExamStatus.DRAFT },
        resultsReleasedAt: null,
        ...courseFilter(currentStaffScope()),
      })
      .select('_id')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    if (!exams.length) return 0;
    const ids = exams.map((exam) => exam._id);

    const [answers, loose] = await Promise.all([
      this.attemptModel.aggregate<{ total: number }>([
        { $match: { platform, exam: { $in: ids } } },
        { $project: { pending: { $add: [MARKS_TO_REVIEW, ESSAYS_TO_GRADE] } } },
        { $group: { _id: null, total: { $sum: '$pending' } } },
      ]),
      this.looseModel.aggregate<{ total: number }>([
        { $match: { exam: { $in: ids }, ...UNASSIGNED_LOOSE } },
        { $group: { _id: { exam: '$exam', copy: '$copy' } } },
        { $count: 'total' },
      ]),
    ]);
    return (answers[0]?.total ?? 0) + (loose[0]?.total ?? 0);
  }
}
