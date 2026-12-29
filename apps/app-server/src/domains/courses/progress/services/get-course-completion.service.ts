import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { READY_LESSON_FILTER } from '../../courses/utils/lesson-ready.util';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';

export interface CourseCompletion {
  total: number;
  completed: number;
  ratio: number;
  finished: boolean;
}

@Injectable()
export class GetCourseCompletionService {
  constructor(
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
  ) {}

  async execute(platformAccountId: string, courseId: Types.ObjectId | string): Promise<CourseCompletion> {
    const course = new Types.ObjectId(String(courseId));

    const ready = await this.lessonModel
      .find({ course, deleted: false, ...READY_LESSON_FILTER })
      .select('_id');

    const total = ready.length;
    if (!total) return { total: 0, completed: 0, ratio: 0, finished: false };

    const completed = await this.progressModel.countDocuments({
      platformAccount: new Types.ObjectId(platformAccountId),
      lesson: { $in: ready.map((lesson) => lesson._id) },
      completedAt: { $ne: null },
    });

    return {
      total,
      completed,
      ratio: completed / total,
      finished: completed >= total,
    };
  }
}
