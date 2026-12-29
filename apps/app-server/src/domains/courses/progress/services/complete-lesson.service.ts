import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { LessonDocument } from '../../courses/schemas/lesson.schema';
import { LessonProgress, LessonProgressDocument } from '../schemas/lesson-progress.schema';
import { LearningEvents } from 'src/domains/events/events/emitters';
import { AnnounceCourseCompletionService } from './announce-course-completion.service';
import { lessonCompletion } from '../utils/lesson-completion.util';
import { LessonKind } from '@academyos/enums';

@Injectable()
export class CompleteLessonService {
  constructor(
    @InjectModel(LessonProgress.name) private readonly progressModel: Model<LessonProgressDocument>,
    private readonly learningEvents: LearningEvents,
    private readonly announceCourseCompletionService: AnnounceCourseCompletionService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    lesson: LessonDocument,
  ): Promise<LessonProgressDocument> {
    if (lesson.kind === LessonKind.VIDEO) {
      throw new BadRequestException({
        code: 'VIDEO_NEEDS_WATCHING',
        message: 'يكتمل درس الفيديو بالمشاهدة لا بالزر',
      });
    }

    if (!lessonCompletion({ hasHomework: Boolean(lesson.homework), homeworkSubmitted: false, contentDone: true })) {
      throw new BadRequestException({ code: 'HOMEWORK_REQUIRED', message: 'يكتمل هذا الدرس بتسليم الواجب' });
    }
    return this.mark(platformId, platformAccountId, lesson);
  }

  async byHomework(platformId: string, platformAccountId: string, lesson: LessonDocument): Promise<void> {
    if (!lessonCompletion({ hasHomework: Boolean(lesson.homework), homeworkSubmitted: true, contentDone: false })) return;
    await this.mark(platformId, platformAccountId, lesson);
  }

  private async mark(platformId: string, platformAccountId: string, lesson: LessonDocument): Promise<LessonProgressDocument> {
    const now = new Date();

    const progress = await this.progressModel.findOneAndUpdate(
      { platformAccount: new Types.ObjectId(platformAccountId), lesson: lesson._id },
      {
        $setOnInsert: {
          platform: new Types.ObjectId(platformId),
          course: lesson.course,
          completedAt: now,
        },
        $set: { lastBeatAt: now },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    ).then(async (doc) => {
      if (doc.completedAt) return doc;

      doc.completedAt = now;
      await doc.save();
      return doc;
    });

    const ref = { platform: platformId, platformAccount: platformAccountId, lesson: lesson._id as never, course: lesson.course };
    this.learningEvents.lessonStarted(ref);
    this.learningEvents.lessonCompleted(ref);
    void this.announceCourseCompletionService.execute(platformId, platformAccountId, lesson.course);

    return progress;
  }
}
