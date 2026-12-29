import type { Messages } from './messages';

export function errorText(m: Messages, _locale: string, error: { code?: string; message?: string } | null | undefined): string {
  const code = error?.code;
  if (code && m.errors.byCode[code]) return m.errors.byCode[code];
  return error?.message || m.common.errorGeneric;
}
