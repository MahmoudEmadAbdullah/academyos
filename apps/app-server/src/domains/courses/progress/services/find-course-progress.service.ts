import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';

@Injectable()
export class FindCourseProgressService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
  ) {}

  execute(platformAccountId: string, courseId: Types.ObjectId | string): Promise<LessonProgressDocument[]> {
    return this.progressModel
      .find({
        platformAccount: new Types.ObjectId(platformAccountId),
        course: new Types.ObjectId(String(courseId)),
      })
      .select('-watched')
      .exec();
  }
}
