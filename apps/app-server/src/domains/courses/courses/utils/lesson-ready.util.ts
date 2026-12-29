import { LessonKind } from '@academyos/enums';

interface LessonContent {
  kind: LessonKind;
  media?: unknown;
  body?: string | null;
  attachments?: unknown[] | null;
}

export function isLessonReady(lesson: LessonContent): boolean {
  if (lesson.kind === LessonKind.TEXT) return Boolean(lesson.body?.trim()) || Boolean(lesson.attachments?.length);
  return Boolean(lesson.media);
}

export const READY_LESSON_FILTER = {
  $or: [
    { kind: LessonKind.TEXT, body: { $regex: /\S/ } },
    { kind: LessonKind.TEXT, 'attachments.0': { $exists: true } },
    { kind: { $ne: LessonKind.TEXT }, media: { $ne: null } },
  ],
};
