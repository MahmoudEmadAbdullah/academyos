export interface TranslatableInstructor {
  name: string;
  title?: string | null;
  bio?: string | null;
  subjects?: string[];
}

export const INSTRUCTOR_SUBJECTS_SEPARATOR = '، ';

export const joinSubjects = (subjects: readonly string[]): string => subjects.join(INSTRUCTOR_SUBJECTS_SEPARATOR);

export const splitSubjects = (value: string): string[] =>
  value
    .split(/[،,]/)
    .map((item) => item.trim())
    .filter(Boolean);

export function translateInstructor<T extends TranslatableInstructor>(target: T, get: (path: string) => string | undefined): T {
  const name = get('name');
  if (name) target.name = name;
  const title = get('title');
  if (title && target.title !== undefined) target.title = title;
  const bio = get('bio');
  if (bio && target.bio !== undefined) target.bio = bio;
  const subjects = get('subjects');
  if (subjects && Array.isArray(target.subjects) && target.subjects.length) target.subjects = splitSubjects(subjects);
  return target;
}
