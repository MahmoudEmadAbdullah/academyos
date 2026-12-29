import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EXAM_STATS_MIN_SAMPLE } from 'src/shared/constants';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import {
  FollowUp,
  followUpOf,
  TagStat,
  tagStats,
} from '../utils/exam-report.util';
import { FindExamService } from './find-exam.service';
import { AttemptStatus, QuestionDifficulty, QuestionType, VoidPolicy } from '@academyos/enums';

export interface QuestionStat {
  source: string;
  text: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  score: number;
  graded: number;
  successRate: number | null;
  voided: VoidPolicy | null;
  wrong: number;
  commonMistake: {
    text: string | null;
    boolean: boolean | null;
    count: number;
  } | null;
}

export interface FormStat {
  index: number;
  attempts: number;
  average: number | null;
  smallSample: boolean;
}

export interface ExamStats {
  graded: number;
  pending: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  distribution: number[];
  forms: FormStat[];
  questions: QuestionStat[];
  tags: TagStat[];
  followUp: FollowUp[];
}

@Injectable()
export class GetExamStatsService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
  ) {}

  async execute(platformId: string, examId: string): Promise<ExamStats> {
    const exam = await this.findExamService.execute(platformId, examId);
    const forms = await this.findExamService.forms(exam);

    const attempts = await this.attemptModel
      .find({ exam: exam._id, status: { $ne: AttemptStatus.IN_PROGRESS } })
      .select(
        'form platformAccount status score maxScore createdAt answers.question answers.score answers.needsReview answers.option answers.boolean',
      )
      .lean();

    const voidOf = new Map(
      (exam.voided ?? []).map((item) => [String(item.question), item.policy]),
    );
    const sourceOf = new Map<string, string>();
    const stats = new Map<
      string,
      QuestionStat & { sum: number; tags: string[]; picks: Map<string, number> }
    >();
    const optionText = new Map<string, string>();
    const questionOf = new Map<
      string,
      (typeof forms)[number]['questions'][number]
    >();

    for (const form of forms) {
      for (const question of form.questions) {
        const source = String(question.source);
        sourceOf.set(String(question._id), source);
        questionOf.set(String(question._id), question);
        for (const option of question.options ?? [])
          optionText.set(String(option._id), option.text);
        if (stats.has(source)) continue;
        stats.set(source, {
          source,
          text: question.text,
          type: question.type,
          difficulty: question.difficulty,
          score: question.score,
          graded: 0,
          successRate: null,
          voided: voidOf.get(source) ?? null,
          sum: 0,
          tags: question.tags ?? [],
          wrong: 0,
          commonMistake: null,
          picks: new Map(),
        });
      }
    }

    const ratios: number[] = [];
    const perForm = new Map<string, number[]>();

    for (const attempt of attempts) {
      for (const answer of attempt.answers ?? []) {
        const stat = stats.get(sourceOf.get(String(answer.question)) ?? '');
        if (!stat || answer.score === null || answer.needsReview) continue;
        stat.graded += 1;
        stat.sum += answer.score;
        if (answer.score >= stat.score) continue;
        stat.wrong += 1;
        const question = questionOf.get(String(answer.question));
        const pick =
          answer.option && question?.type === QuestionType.MCQ
            ? `o:${optionText.get(String(answer.option)) ?? ''}`
            : answer.boolean !== null &&
                answer.boolean !== undefined &&
                question?.type === QuestionType.TRUE_FALSE
              ? `b:${answer.boolean}`
              : null;
        if (pick) stat.picks.set(pick, (stat.picks.get(pick) ?? 0) + 1);
      }

      if (attempt.status !== AttemptStatus.GRADED || !attempt.maxScore)
        continue;
      const ratio = attempt.score / attempt.maxScore;
      ratios.push(ratio);

      const key = String(attempt.form);
      if (!perForm.has(key)) perForm.set(key, []);
      perForm.get(key)!.push(ratio);
    }

    const followUp = followUpOf(
      await this.withPrevious(exam.platform, exam._id, attempts),
    );

    const mean = (values: number[]) =>
      values.length
        ? values.reduce((sum, value) => sum + value, 0) / values.length
        : null;

    const distribution = [0, 0, 0, 0, 0];
    for (const ratio of ratios)
      distribution[Math.min(4, Math.floor(ratio * 5))] += 1;

    return {
      graded: ratios.length,
      pending: attempts.filter(
        (attempt) => attempt.status === AttemptStatus.SUBMITTED,
      ).length,
      average: mean(ratios),
      highest: ratios.length ? Math.max(...ratios) : null,
      lowest: ratios.length ? Math.min(...ratios) : null,
      distribution,
      forms: forms.map((form) => ({
        index: form.index,
        attempts: attempts.filter(
          (attempt) => String(attempt.form) === String(form._id),
        ).length,
        average: mean(perForm.get(String(form._id)) ?? []),
        smallSample:
          (perForm.get(String(form._id)) ?? []).length < EXAM_STATS_MIN_SAMPLE,
      })),
      questions: [...stats.values()].map(
        ({ sum, tags: _tags, picks, ...stat }) => {
          const [top] = [...picks.entries()].sort((a, b) => b[1] - a[1]);
          return {
            ...stat,
            successRate: stat.graded ? sum / (stat.graded * stat.score) : null,
            commonMistake: top
              ? {
                  text: top[0].startsWith('o:') ? top[0].slice(2) : null,
                  boolean: top[0].startsWith('b:') ? top[0] === 'b:true' : null,
                  count: top[1],
                }
              : null,
          };
        },
      ),
      tags: tagStats([...stats.values()].filter((stat) => !stat.voided)),
      followUp,
    };
  }

  private async withPrevious(
    platform: Types.ObjectId,
    examId: Types.ObjectId,
    attempts: Array<{
      platformAccount: Types.ObjectId;
      status: AttemptStatus;
      score: number;
      maxScore: number;
      createdAt?: Date;
    }>,
  ) {
    const graded = attempts.filter(
      (attempt) =>
        attempt.status === AttemptStatus.GRADED && attempt.maxScore > 0,
    );
    if (!graded.length) return [];

    const earlier = await this.attemptModel
      .find({
        platform,
        exam: { $ne: examId },
        status: AttemptStatus.GRADED,
        platformAccount: {
          $in: graded.map((attempt) => attempt.platformAccount),
        },
      })
      .select('platformAccount score maxScore createdAt')
      .sort({ createdAt: -1 })
      .lean();

    return graded.map((attempt) => {
      const before = earlier.find(
        (row) =>
          String(row.platformAccount) === String(attempt.platformAccount) &&
          row.maxScore > 0 &&
          (!attempt.createdAt || (row.createdAt ?? 0) < attempt.createdAt),
      );
      return {
        platformAccount: String(attempt.platformAccount),
        ratio: attempt.score / attempt.maxScore,
        previous: before ? before.score / before.maxScore : null,
      };
    });
  }
}
