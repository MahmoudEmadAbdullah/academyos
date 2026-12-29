import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindQuestionBankService } from '../../question-banks/services/find-question-bank.service';
import {
  Question,
  QuestionDocument,
} from '../../question-banks/schemas/question.schema';
import {
  PracticeCard,
  PracticeCardDocument,
} from '../schemas/practice-card.schema';

export interface BankPracticeStats {
  students: number;
  activeStudents: number;
  answers: number;
  accuracy: number | null;
  hardest: {
    question: string;
    text: string;
    answers: number;
    percent: number;
  }[];
  weakTopics: { tag: string; answers: number; percent: number }[];
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_ANSWERS = 3;

@Injectable()
export class GetBankPracticeStatsService {
  constructor(
    @InjectModel(PracticeCard.name)
    private readonly cardModel: Model<PracticeCardDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    private readonly findQuestionBankService: FindQuestionBankService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
  ): Promise<BankPracticeStats> {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);
    const scope = { platform: new Types.ObjectId(platformId), bank: bank._id };

    const [totals, perQuestion] = await Promise.all([
      this.cardModel.aggregate<{
        answers: number;
        correct: number;
        students: Types.ObjectId[];
        active: Types.ObjectId[];
      }>([
        { $match: scope },
        {
          $group: {
            _id: null,
            answers: { $sum: '$seen' },
            correct: { $sum: '$correct' },
            students: { $addToSet: '$platformAccount' },
            active: {
              $addToSet: {
                $cond: [
                  { $gte: ['$lastAnsweredAt', new Date(Date.now() - WEEK_MS)] },
                  '$platformAccount',
                  '$$REMOVE',
                ],
              },
            },
          },
        },
      ]),
      this.cardModel.aggregate<{
        _id: Types.ObjectId;
        answers: number;
        correct: number;
        students: number;
      }>([
        { $match: scope },
        {
          $group: {
            _id: '$question',
            answers: { $sum: '$seen' },
            correct: { $sum: '$correct' },
            students: { $sum: 1 },
          },
        },
      ]),
    ]);

    const questions = perQuestion.length
      ? await this.questionModel
          .find({ _id: { $in: perQuestion.map((row) => row._id) }, ...scope })
          .select('text tags')
          .lean()
      : [];
    const byId = new Map(
      questions.map((question) => [String(question._id), question] as const),
    );

    const perTag = new Map<string, { answers: number; correct: number }>();
    for (const row of perQuestion) {
      for (const tag of byId.get(String(row._id))?.tags ?? []) {
        const entry = perTag.get(tag) ?? { answers: 0, correct: 0 };
        entry.answers += row.answers;
        entry.correct += row.correct;
        perTag.set(tag, entry);
      }
    }

    const percent = (correct: number, answers: number) =>
      Math.round((correct / answers) * 100);
    const total = totals[0];

    return {
      students: total?.students.length ?? 0,
      activeStudents: total?.active.length ?? 0,
      answers: total?.answers ?? 0,
      accuracy: total?.answers ? percent(total.correct, total.answers) : null,
      hardest: perQuestion
        .filter(
          (row) => row.students >= MIN_ANSWERS && byId.has(String(row._id)),
        )
        .map((row) => ({
          question: String(row._id),
          text: byId.get(String(row._id))!.text.slice(0, 160),
          answers: row.answers,
          percent: percent(row.correct, row.answers),
        }))
        .sort((a, b) => a.percent - b.percent)
        .slice(0, 5),
      weakTopics: [...perTag.entries()]
        .filter(([, row]) => row.answers >= MIN_ANSWERS)
        .map(([tag, row]) => ({
          tag,
          answers: row.answers,
          percent: percent(row.correct, row.answers),
        }))
        .sort((a, b) => a.percent - b.percent)
        .slice(0, 5),
    };
  }
}
