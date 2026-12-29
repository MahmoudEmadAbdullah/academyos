import { LessonProgressDocument } from 'src/domains/courses/progress/schemas/lesson-progress.schema';
import { ApiLessonProgress } from './progress.model';

export const toApiLessonProgress = (row: LessonProgressDocument): ApiLessonProgress => ({
  lesson: String(row.lesson),
  watchedSec: Math.round(row.watchedSec),
  durationSec: Math.round(row.durationSec),
  lastPositionSec: Math.round(row.lastPositionSec),
  completedAt: row.completedAt,
});
