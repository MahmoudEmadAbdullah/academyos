export interface ScheduleViewer {
  groups: string[];
  paidCourses: string[];
  freeCourses: string[];
}

export function sessionVisible(session: { course: string | null; group: string | null }, viewer: ScheduleViewer): boolean {
  if (session.group && !viewer.groups.includes(session.group)) return false;
  if (session.course && !viewer.paidCourses.includes(session.course) && !viewer.freeCourses.includes(session.course)) {
    return false;
  }
  return true;
}

export function weeklyOccurrences(first: Date, weeks: number): Date[] {
  const count = Math.max(1, Math.floor(weeks));
  return Array.from({ length: count }, (_, index) => new Date(first.getTime() + index * 7 * 86_400_000));
}
