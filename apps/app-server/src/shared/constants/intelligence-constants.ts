import { PlatformStage } from '@academyos/enums';

export const STAGE_RULES = {
  setupDays: 14,
  activeEnrollments30: 10,
  stableEnrollments90: 40,
  decliningRatio: 0.5,
} as const;

export const STAGE_VERSION = 1;

export const CLASSIFICATION_BATCH = 100;

export const INSIGHT_STAGES: ReadonlySet<PlatformStage> = new Set([
  PlatformStage.FIRST_STUDENTS,
  PlatformStage.ACTIVE,
  PlatformStage.STABLE,
  PlatformStage.DECLINING,
  PlatformStage.DORMANT,
]);

export const INSIGHT_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export const WEEKLY_INSIGHT_MIN_GAP_MS = 6 * 24 * 60 * 60 * 1000;

export const INSIGHT_MAX_ITEMS = 3;
