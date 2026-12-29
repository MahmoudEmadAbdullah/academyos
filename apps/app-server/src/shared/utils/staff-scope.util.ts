import { AsyncLocalStorage } from 'node:async_hooks';
import { Types } from 'mongoose';

export type StaffScope = { courseIds: string[] } | null;

type Id = Types.ObjectId | string | null | undefined;

const ids = (scope: NonNullable<StaffScope>) => scope.courseIds.map((id) => new Types.ObjectId(id));

export function inScope(scope: StaffScope, course: Id): boolean {
  if (!scope) return true;
  if (!course) return false;
  return scope.courseIds.includes(String(course));
}

export function courseFilter(scope: StaffScope, field = 'course'): Record<string, unknown> {
  if (!scope) return {};
  return { [field]: { $in: ids(scope) } };
}

export function orderInScope(scope: StaffScope, snapshot: { course?: Id; courses?: Id[] | null }): boolean {
  if (!scope) return true;
  const courses = [...(snapshot.courses ?? []), ...(snapshot.course ? [snapshot.course] : [])].map(String);
  if (!courses.length) return false;
  return courses.every((course) => scope.courseIds.includes(course));
}

export function ordersFilter(scope: StaffScope, prefix = 'snapshot'): Record<string, unknown> {
  if (!scope) return {};
  const allowed = ids(scope);
  const course = `${prefix}.course`;
  const courses = `${prefix}.courses`;
  return {
    $and: [
      { $or: [{ [course]: { $ne: null } }, { [`${courses}.0`]: { $exists: true } }] },
      { $or: [{ [course]: null }, { [course]: { $in: allowed } }] },
      { [courses]: { $not: { $elemMatch: { $nin: allowed } } } },
    ],
  };
}

export function mergeScopeCourses(fromInstructor: Id[], explicit: Id[]): string[] {
  return [...new Set([...fromInstructor, ...explicit].filter(Boolean).map(String))].sort();
}

const holder = new AsyncLocalStorage<{ scope: StaffScope; user: string | null }>();

export function withStaffScopeHolder<T>(run: () => T): T {
  return holder.run({ scope: null, user: null }, run);
}

export function setRequestStaffScope(scope: StaffScope, user: string | null = null): void {
  const store = holder.getStore();
  if (!store) return;
  store.scope = scope;
  store.user = scope ? user : null;
}

export const currentStaffScope = (): StaffScope => holder.getStore()?.scope ?? null;

export const currentScopedUser = (): string | null => holder.getStore()?.user ?? null;
