import { toApiCourseRating } from '../../reviews/models/course-review.mapper';
import { CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { CourseSectionDocument } from 'src/domains/courses/courses/schemas/course-section.schema';
import { LessonDocument } from 'src/domains/courses/courses/schemas/lesson.schema';
import { isLessonReady } from 'src/domains/courses/courses/utils/lesson-ready.util';
import {
  ApiCourse,
  ApiCourseSection,
  ApiCourseStats,
  ApiLesson,
  ApiStoreCheckpoint,
  ApiStoreCourse,
  ApiStoreLesson,
} from './course.model';
import { CourseAccess } from '@academyos/enums';

type CourseLike = CourseDocument & { stats?: ApiCourse['stats'] };

const idOrNull = (value: unknown): string | null => (value ? String(value) : null);

export function toApiCourse(course: CourseLike): ApiCourse {
  return {
    _id: String(course._id),
    scid: course.scid,
    title: course.title,
    slug: course.slug,
    description: course.description ?? null,
    cover: course.cover ?? null,
    status: course.status,
    access: course.access ?? null,
    certificate: Boolean(course.certificate),
    position: course.position ?? 0,
    publishedAt: course.publishedAt ?? null,
    stats: course.stats ?? null,
    instructors: ((course as { instructors?: unknown[] }).instructors ?? []).map(String),
    categories: ((course as { categories?: unknown[] }).categories ?? []).map(String),
    createdAt: course.createdAt,
    updatedAt: course.updatedAt,
  };
}

export function toApiSection(section: CourseSectionDocument): ApiCourseSection {
  return {
    _id: String(section._id),
    scid: section.scid,
    parent: idOrNull(section.parent),
    title: section.title,
    position: section.position,
  };
}

export function toApiLesson(lesson: LessonDocument): ApiLesson {
  return {
    _id: String(lesson._id),
    scid: lesson.scid,
    section: idOrNull(lesson.section),
    title: lesson.title,
    kind: lesson.kind,
    media: idOrNull(lesson.media),
    body: lesson.body ?? null,
    attachments: (lesson.attachments ?? []).map((row) => ({ _id: String(row._id), media: String(row.media), title: row.title })),
    durationSec: lesson.durationSec ?? null,
    preview: lesson.preview,
    position: lesson.position,
    ready: isLessonReady(lesson),
    checkpoints: (lesson.checkpoints ?? []).map((row) => ({
      _id: String(row._id),
      atSec: row.atSec,
      question: row.question,
      options: row.options,
      correct: row.correct,
    })),
  };
}

export function toApiStoreCheckpoints(lesson: LessonDocument, passed: Set<string>): ApiStoreCheckpoint[] {
  return [...(lesson.checkpoints ?? [])]
    .sort((a, b) => a.atSec - b.atSec)
    .map((row) => ({
      _id: String(row._id),
      atSec: row.atSec,
      question: row.question,
      options: row.options,
      passed: passed.has(String(row._id)),
    }));
}

export function toApiStoreLesson(lesson: LessonDocument): ApiStoreLesson {
  return {
    _id: String(lesson._id),
    section: idOrNull(lesson.section),
    title: lesson.title,
    kind: lesson.kind,
    durationSec: lesson.durationSec ?? null,
    preview: lesson.preview,
    position: lesson.position,
  };
}

export function toStoreCourse(course: CourseLike | Record<string, any>, stats: ApiCourseStats): ApiStoreCourse {
  return {
    scid: course.scid,
    title: course.title,
    slug: course.slug,
    description: course.description ?? null,
    cover: course.cover ?? null,
    access: course.access ?? CourseAccess.FREE,
    certificate: Boolean(course.certificate),
    stats,
    rating: toApiCourseRating(course as never),
    instructors: [],
    categories: [],
  };
}
