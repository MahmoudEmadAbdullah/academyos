import { FilterQuery } from 'mongoose';

export function activeFilter<T>(active: boolean | undefined): FilterQuery<T> {
  if (typeof active !== 'boolean') return {};
  return { active: active ? { $ne: false } : false } as FilterQuery<T>;
}
