import { Injectable, Logger } from '@nestjs/common';
import { Types } from 'mongoose';
import { LearningEvents } from 'src/domains/events/events/emitters';
import { GetCourseCompletionService } from './get-course-completion.service';

@Injectable()
export class AnnounceCourseCompletionService {
  private readonly logger = new Logger(AnnounceCourseCompletionService.name);

  constructor(
    private readonly getCourseCompletionService: GetCourseCompletionService,
    private readonly learningEvents: LearningEvents,
  ) {}

  async execute(platformId: string, platformAccountId: string, course: Types.ObjectId): Promise<void> {
    try {
      const completion = await this.getCourseCompletionService.execute(platformAccountId, course);
      if (!completion.finished) return;

      this.learningEvents.courseCompleted({ platform: platformId, platformAccount: platformAccountId, course });
    } catch (error) {
      this.logger.warn(`course completion check failed · ${(error as Error).message}`);
    }
  }
}
