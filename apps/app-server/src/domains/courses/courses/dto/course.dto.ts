import { CourseAccess, CourseItemType, CourseStatus, LessonKind } from '@academyos/enums';

export interface CreateCourseDto {
  title: string;
  slug?: string | null;
  description?: string | null;
  instructors?: string[];
}

export interface UpdateCourseDto {
  title?: string;
  slug?: string;
  description?: string | null;
  cover?: string | null;
  access?: CourseAccess | null;
  certificate?: boolean;
}

export interface FindPlatformCoursesDto {
  page?: number;
  limit?: number;
  search?: string;
  status?: CourseStatus;
  selected?: string[];
  categories?: { in?: string[]; notIn?: string[] };
  recent?: boolean;
}

export interface CreateCourseSectionDto {
  title: string;
  parent?: string | null;
}

export interface CreateLessonDto {
  title: string;
  kind: LessonKind;
  section?: string | null;
}

export interface LessonCheckpointDto {
  id?: string | null;
  atSec: number;
  question: string;
  options: string[];
  correct: number;
}

export interface UpdateLessonDto {
  title?: string;
  body?: string | null;
  media?: string | null;
  attachments?: string[];
  preview?: boolean;
  checkpoints?: LessonCheckpointDto[];
}

export interface CourseItemRef {
  type: CourseItemType;
  id: string;
}
