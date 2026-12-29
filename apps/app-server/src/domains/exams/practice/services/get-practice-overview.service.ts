import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EVENTS_TIMEZONE } from 'src/shared/constants';
import {
  Question,
  QuestionDocument,
} from '../../question-banks/schemas/question.schema';
import {
  PracticeCard,
  PracticeCardDocument,
} from '../schemas/practice-card.schema';
import {
  PracticeSession,
  PracticeSessionDocument,
} from '../schemas/practice-session.schema';
import {
  lastDays,
  practiceDay,
  practiceStreak,
} from '../utils/pick-practice.util';
import { FindPracticePoolService } from './find-practice-pool.service';

export interface TopicMastery {
  tag: string;
  answered: number;
  percent: number;
}

export interface PracticeOverview {
  available: boolean;
  today: PracticeSessionDocument | null;
  day: string;
  streak: { current: number; best: number };
  week: { day: string; done: boolean }[];
  totals: {
    answered: number;
    correct: number;
    questions: number;
    mastered: number;
    due: number;
  };
  topics: TopicMastery[];
}

const TOPIC_MIN_ANSWERS = 3;
const MAX_TOPICS = 6;
const MASTERED_BOX = 3;

@Injectable()
export class GetPracticeOverviewService {
  constructor(
    @InjectModel(PracticeSession.name)
    private readonly sessionModel: Model<PracticeSessionDocument>,
    @InjectModel(PracticeCard.name)
    private readonly cardModel: Model<PracticeCardDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    private readonly findPracticePoolService: FindPracticePoolService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
  ): Promise<PracticeOverview> {
    const platformAccount = new Types.ObjectId(platformAccountId);
    const now = new Date();
    const day = practiceDay(now, EVENTS_TIMEZONE);

    const [pool, today, completed] = await Promise.all([
      this.findPracticePoolService.execute(platformId, platformAccountId),
      this.sessionModel.findOne({ platformAccount, day }),
      this.sessionModel
        .find({ platformAccount, completedAt: { $ne: null } })
        .select('day')
        .sort({ day: -1 })
        .limit(400)
        .lean(),
    ]);

    const days = completed.map((row) => row.day);
    const done = new Set(days);

    const cards = pool.banks.length
      ? await this.cardModel
          .find({ platformAccount, bank: { $in: pool.banks } })
          .select('question box dueAt seen correct')
          .lean()
      : [];

    const tagsOf = new Map(
      pool.questions.map((question) => [question.id, question.tags] as const),
    );
    const perTag = new Map<string, { answered: number; correct: number }>();
    for (const card of cards) {
      for (const tag of tagsOf.get(String(card.question)) ?? []) {
        const row = perTag.get(tag) ?? { answered: 0, correct: 0 };
        row.answered += card.seen;
        row.correct += card.correct;
        perTag.set(tag, row);
      }
    }

    const live = cards.filter((card) => tagsOf.has(String(card.question)));

    return {
      available: pool.questions.length > 0,
      today,
      day,
      streak: practiceStreak(days, day),
      week: lastDays(day, 7).map((value) => ({
        day: value,
        done: done.has(value),
      })),
      totals: {
        answered: cards.reduce((sum, card) => sum + card.seen, 0),
        correct: cards.reduce((sum, card) => sum + card.correct, 0),
        questions: pool.questions.length,
        mastered: live.filter((card) => card.box >= MASTERED_BOX).length,
        due: live.filter((card) => card.dueAt.getTime() <= now.getTime())
          .length,
      },
      topics: [...perTag.entries()]
        .filter(([, row]) => row.answered >= TOPIC_MIN_ANSWERS)
        .map(([tag, row]) => ({
          tag,
          answered: row.answered,
          percent: Math.round((row.correct / row.answered) * 100),
        }))
        .sort((a, b) => a.percent - b.percent || b.answered - a.answered)
        .slice(0, MAX_TOPICS),
    };
  }
}
