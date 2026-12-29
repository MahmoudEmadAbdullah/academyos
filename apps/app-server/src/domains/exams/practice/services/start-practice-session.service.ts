import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EVENTS_TIMEZONE, PRACTICE_SESSION_SIZE } from 'src/shared/constants';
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
  PracticeCardState,
  pickPracticeQuestions,
  practiceDay,
} from '../utils/pick-practice.util';
import { FindPracticePoolService } from './find-practice-pool.service';

@Injectable()
export class StartPracticeSessionService {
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
  ): Promise<PracticeSessionDocument> {
    const platform = new Types.ObjectId(platformId);
    const platformAccount = new Types.ObjectId(platformAccountId);
    const now = new Date();
    const day = practiceDay(now, EVENTS_TIMEZONE);

    const existing = await this.sessionModel.findOne({ platformAccount, day });
    if (existing) return existing;

    const pool = await this.findPracticePoolService.execute(
      platformId,
      platformAccountId,
    );
    if (!pool.questions.length) {
      throw new BadRequestException({
        code: 'PRACTICE_UNAVAILABLE',
        message: 'لا يوجد تدريب متاح لك حاليًّا',
      });
    }

    const cards = await this.cardModel
      .find({ platformAccount, bank: { $in: pool.banks } })
      .select('question box dueAt lastCorrect')
      .lean();
    const states = new Map<string, PracticeCardState>(
      cards.map((card) => [
        String(card.question),
        { box: card.box, dueAt: card.dueAt, lastCorrect: card.lastCorrect },
      ]),
    );

    const tagsOf = new Map(
      pool.questions.map((question) => [question.id, question.tags] as const),
    );
    const weakTags = await this.findPracticePoolService.examWeakTags(
      platformId,
      platformAccountId,
    );
    for (const card of cards) {
      if (!card.lastCorrect)
        for (const tag of tagsOf.get(String(card.question)) ?? [])
          weakTags.add(tag);
    }

    const picks = pickPracticeQuestions({
      pool: pool.questions,
      cards: states,
      weakTags,
      size: PRACTICE_SESSION_SIZE,
      now,
      seed: `${platformAccountId}:${day}`,
    });

    const questions = await this.questionModel
      .find({
        _id: { $in: picks.map((pick) => new Types.ObjectId(pick.id)) },
        platform,
        deleted: false,
      })
      .lean();
    const byId = new Map(
      questions.map((question) => [String(question._id), question] as const),
    );

    const items = picks
      .map((pick) => ({ pick, question: byId.get(pick.id) }))
      .filter(
        (
          row,
        ): row is {
          pick: (typeof picks)[number];
          question: NonNullable<typeof row.question>;
        } => Boolean(row.question),
      )
      .map(({ pick, question }) => ({
        question: question._id,
        bank: question.bank,
        type: question.type,
        difficulty: question.difficulty,
        reason: pick.reason,
        text: question.text,
        options: (question.options ?? []).map((option) => ({
          _id: option._id,
          text: option.text,
        })),
        tags: question.tags ?? [],
        correctOption: question.correctOption ?? null,
        correctBoolean: question.correctBoolean ?? null,
        explanation: question.explanation ?? null,
      }));

    try {
      return await this.sessionModel.create({
        platform,
        platformAccount,
        day,
        items,
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return (await this.sessionModel.findOne({ platformAccount, day }))!;
    }
  }
}
