import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Lesson, LessonDocument } from '../schemas/lesson.schema';

@Injectable()
export class SetLessonHomeworkService {
  constructor(@InjectModel(Lesson.name) private readonly model: Model<LessonDocument>) {}

  async link(platformId: string, lessonId: string, examId: string): Promise<boolean> {
    const exam = new Types.ObjectId(examId);
    const result = await this.model.updateOne(
      { _id: new Types.ObjectId(lessonId), platform: new Types.ObjectId(platformId), deleted: false, homework: { $in: [null, exam] } },
      { $set: { homework: exam } },
    );
    return result.matchedCount > 0;
  }

  async unlink(platformId: string, lessonId: string, examId: string): Promise<void> {
    await this.model.updateOne(
      { _id: new Types.ObjectId(lessonId), platform: new Types.ObjectId(platformId), homework: new Types.ObjectId(examId) },
      { $set: { homework: null } },
    );
  }
}
