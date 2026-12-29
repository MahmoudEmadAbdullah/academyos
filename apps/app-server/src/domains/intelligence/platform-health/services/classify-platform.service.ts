import { Injectable } from '@nestjs/common';
import { STAGE_RULES } from 'src/shared/constants';
import { PlatformStage } from '@academyos/enums';

export interface StageSignals {
  ageDays: number;
  coursesPublished: number;
  enrollmentsTotal: number;
  enrollments30: number;
  enrollmentsPrev30: number;
  enrollments90: number;
  activity30: number;
}

@Injectable()
export class ClassifyPlatformService {
  execute(signals: StageSignals): PlatformStage {
    if (signals.enrollmentsTotal === 0) {
      if (signals.coursesPublished > 0) return PlatformStage.READY;
      return signals.ageDays < STAGE_RULES.setupDays ? PlatformStage.SETUP : PlatformStage.STALLED;
    }

    if (signals.activity30 === 0) return PlatformStage.DORMANT;

    if (
      signals.enrollmentsPrev30 >= STAGE_RULES.activeEnrollments30 &&
      signals.enrollments30 < signals.enrollmentsPrev30 * STAGE_RULES.decliningRatio
    ) {
      return PlatformStage.DECLINING;
    }

    if (signals.enrollments30 < STAGE_RULES.activeEnrollments30) return PlatformStage.FIRST_STUDENTS;

    return signals.enrollments90 >= STAGE_RULES.stableEnrollments90 ? PlatformStage.STABLE : PlatformStage.ACTIVE;
  }
}
