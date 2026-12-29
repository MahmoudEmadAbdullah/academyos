import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EVENTS_TIMEZONE } from 'src/shared/constants';
import { ExamEvents } from 'src/domains/events/events/emitters';
import {
  PracticeCard,
  PracticeCardDocument,
} from '../schemas/practice-card.schema';
import {
  PracticeSession,
  PracticeSessionDocument,
} from '../schemas/practice-session.schema';
import { nextCardState, practiceDay } from '../utils/pick-practice.util';
import { QuestionType } from '@academyos/enums';

export interface PracticeAnswerInput {
  question: string;
  option?: string | null;
  boolean?: boolean | null;
}

@Injectable()
export class AnswerPracticeService {
  constructor(
    @InjectModel(PracticeSession.name)
    private readonly sessionModel: Model<PracticeSessionDocument>,
    @InjectModel(PracticeCard.name)
    private readonly cardModel: Model<PracticeCardDocument>,
    private readonly examEvents: ExamEvents,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    input: PracticeAnswerInput,
  ): Promise<PracticeSessionDocument> {
    if (!Types.ObjectId.isValid(input.question))
      throw new NotFoundException('السؤال غير موجود في تدريب اليوم');

    const platformAccount = new Types.ObjectId(platformAccountId);
    const question = new Types.ObjectId(input.question);
    const now = new Date();
    const day = practiceDay(now, EVENTS_TIMEZONE);

    const session = await this.sessionModel.findOne({ platformAccount, day });
    const item = session?.items.find(
      (row) => String(row.question) === String(question),
    );
    if (!session || !item)
      throw new NotFoundException('السؤال غير موجود في تدريب اليوم');
    if (item.answeredAt) return session;

    let correct: boolean;
    let answerOption: Types.ObjectId | null = null;
    let answerBoolean: boolean | null = null;

    if (item.type === QuestionType.MCQ) {
      const chosen = item.options.find(
        (option) => String(option._id) === String(input.option ?? ''),
      );
      if (!chosen)
        throw new BadRequestException(
          'يُرجى اختيار إجابة من الاختيارات المعروضة',
        );
      answerOption = chosen._id;
      correct = String(item.correctOption) === String(chosen._id);
    } else {
      if (typeof input.boolean !== 'boolean')
        throw new BadRequestException('يُرجى اختيار «صح» أو «خطأ»');
      answerBoolean = input.boolean;
      correct = item.correctBoolean === input.boolean;
    }

    const written = await this.sessionModel.findOneAndUpdate(
      {
        _id: session._id,
        items: { $elemMatch: { question, answeredAt: null } },
      },
      {
        $set: {
          'items.$.answerOption': answerOption,
          'items.$.answerBoolean': answerBoolean,
          'items.$.correct': correct,
          'items.$.answeredAt': now,
        },
      },
      { new: true },
    );
    if (!written) return (await this.sessionModel.findById(session._id))!;

    const card = await this.cardModel
      .findOne({ platformAccount, question })
      .select('box')
      .lean();
    const next = nextCardState(card ? { box: card.box } : null, correct, now);
    await this.cardModel.updateOne(
      { platformAccount, question },
      {
        $set: {
          box: next.box,
          dueAt: next.dueAt,
          lastCorrect: correct,
          lastAnsweredAt: now,
        },
        $inc: { seen: 1, correct: correct ? 1 : 0 },
        $setOnInsert: {
          platform: new Types.ObjectId(platformId),
          bank: item.bank,
        },
      },
      { upsert: true },
    );

    if (written.items.every((row) => row.answeredAt) && !written.completedAt) {
      const done = await this.sessionModel.findOneAndUpdate(
        { _id: written._id, completedAt: null },
        { $set: { completedAt: now } },
        { new: true },
      );
      if (done) {
        this.examEvents.practiceCompleted({
          platform: done.platform,
          platformAccount,
          day,
          correct: done.items.filter((row) => row.correct).length,
          total: done.items.length,
        });
        return done;
      }
    }
    return written;
  }
}
