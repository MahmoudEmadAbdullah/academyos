import type { Request } from 'express';

const store = new WeakMap<Request, Map<string, Promise<unknown>>>();

export function requestMemo<T>(req: Request, key: string, load: () => Promise<T>): Promise<T> {
  let entries = store.get(req);
  if (!entries) {
    entries = new Map();
    store.set(req, entries);
  }
  const existing = entries.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const pending = load();
  entries.set(key, pending);
  return pending;
}
