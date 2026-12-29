import { AsyncLocalStorage } from 'node:async_hooks';

export type AuditChange = { field: string; before: string | null; after: string | null };

export type AuditNote = {
  account?: string | null;
  subject?: string | null;
  context?: string | null;
  changes?: AuditChange[];
  reason?: string | null;
  amountMinor?: number | null;
  currency?: string | null;
};

const MAX_CHANGES = 12;
const MAX_TEXT = 160;

const holder = new AsyncLocalStorage<{ note: AuditNote | null }>();

export function withAuditHolder<T>(run: () => T): T {
  return holder.run({ note: null }, run);
}

const clip = (value: string | null | undefined): string | null => {
  if (value == null) return null;
  const text = String(value).trim();
  return text ? text.slice(0, MAX_TEXT) : null;
};

export function noteAudit(note: AuditNote): void {
  const store = holder.getStore();
  if (!store) return;
  const changes = (note.changes ?? [])
    .map((change) => ({ field: change.field, before: clip(change.before), after: clip(change.after) }))
    .filter((change) => change.before !== change.after);
  const current = store.note;
  store.note = {
    account: note.account ?? current?.account ?? null,
    subject: clip(note.subject) ?? current?.subject ?? null,
    context: clip(note.context) ?? current?.context ?? null,
    changes: [...(current?.changes ?? []), ...changes].slice(0, MAX_CHANGES),
    reason: clip(note.reason) ?? current?.reason ?? null,
    amountMinor: note.amountMinor ?? current?.amountMinor ?? null,
    currency: note.currency ?? current?.currency ?? null,
  };
}

export const currentAuditNote = (): AuditNote | null => holder.getStore()?.note ?? null;
