import type { PopulateOptions } from 'mongoose';

export const SESSION_REFS: PopulateOptions[] = [
  { path: 'course', select: 'title slug instructors', populate: { path: 'instructors', select: 'name' } },
  { path: 'group', select: 'name color' },
  { path: 'instructor', select: 'name' },
];
