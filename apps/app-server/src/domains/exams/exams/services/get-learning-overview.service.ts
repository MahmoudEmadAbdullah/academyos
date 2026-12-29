import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { periodStart } from 'src/domains/events/events/utils/period-range.util';
import { EXAM_FOLLOW_UP_BELOW } from 'src/shared/constants';
import {
  courseFilter,
  currentStaffScope,
} from 'src/shared/utils/staff-scope.util';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from '../schemas/exam.schema';
import { ExamForm, ExamFormDocument } from '../schemas/exam-form.schema';
import { TagStat, tagStats } from '../utils/exam-report.util';
import { examClosed, resultsOpen } from '../utils/result-visibility.util';
import { AnalyticsPeriod, AttemptStatus, ExamKind, ExamStatus } from '@academyos/enums';

const MAX_EXAMS = 100;
const MAX_STUDENTS = 20;
const MIN_TAG_ANSWERS = 3;

export interface LearningExamRow {
  exam: ExamDocument;
  submitted: number;
  graded: number;
  pending: number;
  average: number | null;
  open: boolean;
  readyUnreleased: boolean;
  weakestTag: { tag: string; successRate: number } | null;
}

export interface LearningOverview {
  exams: LearningExamRow[];
  totals: {
    exams: number;
    homework: number;
    graded: number;
    pending: number;
    average: number | null;
    readyUnreleased: number;
  };
  tags: TagStat[];
  students: { platformAccount: string; average: number; exams: number }[];
}

@Injectable()
export class GetLearningOverviewService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
  ) {}

  async execute(
    platformId: string,
    period: AnalyticsPeriod,
    now = new Date(),
  ): Promise<LearningOverview> {
    const platform = new Types.ObjectId(platformId);
    const from = periodStart(period, now);
    const exams = await this.examModel
      .find({
        platform,
        deleted: false,
        status: { $ne: ExamStatus.DRAFT },
        ...courseFilter(currentStaffScope()),
        $or: [
          { closesAt: { $gte: from } },
          { opensAt: { $gte: from } },
          { closesAt: null, createdAt: { $gte: from } },
        ],
      })
      .sort({ closesAt: -1, createdAt: -1 })
      .limit(MAX_EXAMS)
      .exec();
    if (!exams.length)
      return {
        exams: [],
        totals: {
          exams: 0,
          homework: 0,
          graded: 0,
          pending: 0,
          average: null,
          readyUnreleased: 0,
        },
        tags: [],
        students: [],
      };

    const ids = exams.map((exam) => exam._id);
    const [attempts, forms] = await Promise.all([
      this.attemptModel
        .find({
          platform,
          exam: { $in: ids },
          status: { $ne: AttemptStatus.IN_PROGRESS },
        })
        .select(
          'exam platformAccount status score maxScore answers.question answers.score answers.needsReview',
        )
        .lean(),
      this.formModel
        .find({ platform, exam: { $in: ids } })
        .select(
          'exam questions._id questions.source questions.tags questions.score',
        )
        .lean(),
    ]);

    const questionOf = new Map<
      string,
      { key: string; tags: string[]; score: number }
    >();
    for (const form of forms) {
      for (const question of form.questions) {
        questionOf.set(String(question._id), {
          key: `${String(form.exam)}:${String(question.source)}`,
          tags: question.tags ?? [],
          score: question.score,
        });
      }
    }

    const perQuestion = new Map<
      string,
      {
        exam: string;
        source: string;
        tags: string[];
        score: number;
        graded: number;
        sum: number;
      }
    >();
    const perStudent = new Map<string, number[]>();
    for (const attempt of attempts) {
      for (const answer of attempt.answers ?? []) {
        const question = questionOf.get(String(answer.question));
        if (!question || answer.score === null || answer.needsReview) continue;
        const row = perQuestion.get(question.key) ?? {
          exam: String(attempt.exam),
          source: question.key,
          tags: question.tags,
          score: question.score,
          graded: 0,
          sum: 0,
        };
        row.graded += 1;
        row.sum += answer.score;
        perQuestion.set(question.key, row);
      }
      if (attempt.status === AttemptStatus.GRADED && attempt.maxScore > 0) {
        const key = String(attempt.platformAccount);
        perStudent.set(key, [
          ...(perStudent.get(key) ?? []),
          attempt.score / attempt.maxScore,
        ]);
      }
    }

    const mean = (values: number[]) =>
      values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : null;
    const rows = exams.map((exam): LearningExamRow => {
      const mine = attempts.filter(
        (attempt) => String(attempt.exam) === String(exam._id),
      );
      const graded = mine.filter(
        (attempt) =>
          attempt.status === AttemptStatus.GRADED && attempt.maxScore > 0,
      );
      const open = resultsOpen(exam, now);
      const weakest = tagStats(
        [...perQuestion.values()].filter(
          (row) => row.exam === String(exam._id),
        ),
      ).find(
        (tag) => tag.successRate !== null && tag.graded >= MIN_TAG_ANSWERS,
      );
      return {
        exam,
        submitted: mine.length,
        graded: graded.length,
        pending: mine.length - graded.length,
        average: mean(
          graded.map((attempt) => attempt.score / attempt.maxScore),
        ),
        open,
        readyUnreleased: !open && examClosed(exam, now) && graded.length > 0,
        weakestTag: weakest
          ? { tag: weakest.tag, successRate: weakest.successRate as number }
          : null,
      };
    });

    const students = [...perStudent.entries()]
      .map(([platformAccount, ratios]) => ({
        platformAccount,
        average: mean(ratios) as number,
        exams: ratios.length,
      }))
      .filter((row) => row.average < EXAM_FOLLOW_UP_BELOW)
      .sort((a, b) => a.average - b.average)
      .slice(0, MAX_STUDENTS);

    const allGraded = [...perStudent.values()].flat();
    return {
      exams: rows,
      totals: {
        exams: exams.filter((exam) => exam.kind !== ExamKind.HOMEWORK).length,
        homework: exams.filter((exam) => exam.kind === ExamKind.HOMEWORK)
          .length,
        graded: allGraded.length,
        pending: rows.reduce((sum, row) => sum + row.pending, 0),
        average: mean(allGraded),
        readyUnreleased: rows.filter((row) => row.readyUnreleased).length,
      },
      tags: tagStats([...perQuestion.values()])
        .filter(
          (tag) => tag.successRate !== null && tag.graded >= MIN_TAG_ANSWERS,
        )
        .slice(0, 8),
      students,
    };
  }
}
