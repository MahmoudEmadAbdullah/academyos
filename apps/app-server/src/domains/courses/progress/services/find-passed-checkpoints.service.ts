import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';

@Injectable()
export class FindPassedCheckpointsService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
  ) {}

  async execute(platformAccountId: string, lessonId: unknown): Promise<Set<string>> {
    const row = await this.progressModel
      .findOne({ platformAccount: new Types.ObjectId(platformAccountId), lesson: lessonId })
      .select('checkpoints')
      .lean();

    return new Set((row?.checkpoints ?? []).filter((item) => item.passedAt).map((item) => String(item.checkpoint)));
  }
}
