export const BACK_PARAM = "back";
const RETURN_PATH = /^\/(?![/\\])[A-Za-z0-9\-._~/%]*$/;

export function safeReturnPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const path = raw.trim();
  if (path.length > 200 || !RETURN_PATH.test(path) || /%(2f|5c)/i.test(path) || path.includes("..")) return null;
  return path;
}

export function walletTopUpHref(walletHref: string, params: Record<string, string>, back: string): string {
  const query = new URLSearchParams(params);
  const path = safeReturnPath(back);
  if (path) query.set(BACK_PARAM, path);
  return `${walletHref}?${query}`;
}
