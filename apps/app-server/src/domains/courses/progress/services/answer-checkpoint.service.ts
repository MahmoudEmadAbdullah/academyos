import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CHECKPOINT_MAX_STORED_CHOICES } from 'src/shared/constants';
import { LessonDocument } from '../../courses/schemas/lesson.schema';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { LessonKind } from '@academyos/enums';

export interface AnswerCheckpointInput {
  platform: string;
  platformAccount: string;
  lesson: LessonDocument;
  checkpoint: string;
  answer: number;
}

export interface CheckpointResult {
  correct: boolean;
  passed: boolean;
  attempts: number;
}

@Injectable()
export class AnswerCheckpointService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
  ) {}

  async execute(input: AnswerCheckpointInput): Promise<CheckpointResult> {
    const { lesson } = input;
    if (lesson.kind !== LessonKind.VIDEO) throw new NotFoundException('السؤال غير موجود');

    const ordered = [...(lesson.checkpoints ?? [])].sort((a, b) => a.atSec - b.atSec);
    const index = ordered.findIndex((row) => String(row._id) === input.checkpoint);
    if (index < 0) throw new NotFoundException('السؤال غير موجود');
    const checkpoint = ordered[index];

    if (!Number.isInteger(input.answer) || input.answer < 0 || input.answer >= checkpoint.options.length) {
      throw new BadRequestException({ code: 'INVALID_ANSWER', message: 'يُرجى اختيار إجابة من الاختيارات' });
    }

    const platformAccount = new Types.ObjectId(input.platformAccount);
    const key = { platformAccount, lesson: lesson._id };

    const progress = await this.progressModel.findOneAndUpdate(
      key,
      { $setOnInsert: { platform: new Types.ObjectId(input.platform), course: lesson.course } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    const answers = new Map((progress.checkpoints ?? []).map((row) => [String(row.checkpoint), row]));

    const blocked = ordered.slice(0, index).some((row) => !answers.get(String(row._id))?.passedAt);
    if (blocked) {
      throw new BadRequestException({ code: 'CHECKPOINT_OUT_OF_ORDER', message: 'يُرجى الإجابة عن الأسئلة السابقة أولًا' });
    }

    const correct = input.answer === checkpoint.correct;
    const mine = answers.get(String(checkpoint._id));
    if (mine?.passedAt) return { correct, passed: true, attempts: mine.attempts };

    await this.progressModel.updateOne(
      { ...key, 'checkpoints.checkpoint': { $ne: checkpoint._id } },
      { $push: { checkpoints: { checkpoint: checkpoint._id, attempts: 0, choices: [], passedAt: null } } },
    );

    const now = new Date();
    const updated = await this.progressModel.findOneAndUpdate(
      { ...key, checkpoints: { $elemMatch: { checkpoint: checkpoint._id, passedAt: null } } },
      {
        $inc: { 'checkpoints.$.attempts': 1 },
        $push: {
          'checkpoints.$.choices': {
            $each: [{ option: input.answer, text: checkpoint.options[input.answer], correct, at: now }],
            $slice: CHECKPOINT_MAX_STORED_CHOICES,
          },
        },
        ...(correct ? { $set: { 'checkpoints.$.passedAt': now } } : {}),
      },
      { new: true },
    );

    const row = (updated ?? (await this.progressModel.findOne(key)))?.checkpoints.find(
      (item) => String(item.checkpoint) === String(checkpoint._id),
    );

    return { correct, passed: Boolean(row?.passedAt), attempts: row?.attempts ?? 1 };
  }
}
