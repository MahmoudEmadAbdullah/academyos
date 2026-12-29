const MAX_ENTRIES = 5000;
const store = new Map<string, { at: number; value: Promise<unknown> }>();

export function cachedFor<T>(
  key: string,
  ttlMs: number,
  run: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now - hit.at < ttlMs) return hit.value as Promise<T>;
  const value = run();
  store.set(key, { at: now, value });
  value.catch(() => store.delete(key));
  if (store.size > MAX_ENTRIES) {
    for (const old of store.keys()) {
      store.delete(old);
      if (store.size <= MAX_ENTRIES * 0.8) break;
    }
  }
  return value;
}
