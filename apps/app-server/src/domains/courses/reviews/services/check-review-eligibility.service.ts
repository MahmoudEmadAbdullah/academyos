import { Injectable } from '@nestjs/common';
import { CheckCourseAccessService } from '../../access/services';
import { CourseDocument } from '../../courses/schemas/course.schema';
import { GetCourseCompletionService } from '../../progress/services';

export type ReviewBlock = 'NO_ACCESS' | 'NOT_STARTED';

export interface ReviewEligibility {
  allowed: boolean;
  reason: ReviewBlock | null;
  completed: boolean;
}

@Injectable()
export class CheckReviewEligibilityService {
  constructor(
    private readonly checkCourseAccessService: CheckCourseAccessService,
    private readonly getCourseCompletionService: GetCourseCompletionService,
  ) {}

  async execute(platformAccountId: string, course: CourseDocument): Promise<ReviewEligibility> {
    const access = await this.checkCourseAccessService.execute(platformAccountId, course);
    if (!access.allowed) return { allowed: false, reason: 'NO_ACCESS', completed: false };

    const completion = await this.getCourseCompletionService.execute(platformAccountId, course._id as never);
    if (completion.completed < 1) return { allowed: false, reason: 'NOT_STARTED', completed: false };

    return { allowed: true, reason: null, completed: completion.finished };
  }
}
