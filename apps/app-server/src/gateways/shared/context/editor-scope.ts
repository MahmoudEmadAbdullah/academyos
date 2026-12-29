import { AsyncLocalStorage } from 'node:async_hooks';

const storage = new AsyncLocalStorage<{ platformTheme: string | null }>();

export function withEditorScope<T>(platformTheme: string | null, run: () => T): T {
  return storage.run({ platformTheme }, run);
}

export const currentEditorTheme = (): string | null =>
  storage.getStore()?.platformTheme ?? null;
