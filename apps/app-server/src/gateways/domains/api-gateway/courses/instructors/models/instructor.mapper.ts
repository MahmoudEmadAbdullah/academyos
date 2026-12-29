import { InstructorDocument } from 'src/domains/courses/instructors/schemas/instructor.schema';
import { PlatformInstructorRow } from 'src/domains/courses/instructors/services';
import { ApiInstructor } from './instructor.model';

export function toApiInstructor(row: PlatformInstructorRow | { instructor: InstructorDocument; courses?: number; published?: number }): ApiInstructor {
  const { instructor } = row;
  return {
    _id: String(instructor._id),
    scid: instructor.scid,
    slug: instructor.slug,
    name: instructor.name,
    title: instructor.title ?? null,
    bio: instructor.bio ?? null,
    photo: instructor.photo ?? null,
    photoUrl: instructor.photo ?? null,
    subjects: instructor.subjects ?? [],
    visible: instructor.visible !== false,
    position: instructor.position ?? 0,
    courses: row.courses ?? 0,
    publishedCourses: row.published ?? 0,
    hasAccount: Boolean(instructor.user),
  };
}
