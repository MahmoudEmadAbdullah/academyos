export const RETURN_PATH_MAX = 200;
const RETURN_PATH = /^\/(?![/\\])[A-Za-z0-9\-._~/%]*$/;

export function safeReturnPath(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null;
  const path = raw.trim();
  if (!path || path.length > RETURN_PATH_MAX || !RETURN_PATH.test(path)) return null;
  if (/%(2f|5c)/i.test(path) || path.includes('..')) return null;
  return path;
}

export const APP_RETURN_URL_MAX = 300;
const APP_RETURN_URL = /^([a-z][a-z0-9+.-]*):\/\/[A-Za-z0-9\-._~/%:@]*$/;

export function safeAppReturnUrl(raw: string | null | undefined, allowedSchemes: readonly string[]): string | null {
  if (typeof raw !== 'string') return null;
  const url = raw.trim();
  if (!url || url.length > APP_RETURN_URL_MAX) return null;
  const match = APP_RETURN_URL.exec(url);
  if (!match) return null;
  const scheme = match[1];
  if (scheme === 'http' || scheme === 'https' || !allowedSchemes.includes(scheme)) return null;
  if (/%(2f|5c)/i.test(url) || url.includes('..')) return null;
  return url;
}

export function paymentReturnTarget(
  dashboardOrigin: string,
  returnPath: string | null | undefined,
  paymentId: string | null,
  app?: { url: string | null | undefined; schemes: readonly string[] },
): string {
  const appUrl = app ? safeAppReturnUrl(app.url, app.schemes) : null;
  if (appUrl) return paymentId ? `${appUrl}?payment=${paymentId}` : appUrl;
  const path = safeReturnPath(returnPath) ?? '/wallet';
  return paymentId ? `${dashboardOrigin}${path}?payment=${paymentId}` : `${dashboardOrigin}${path}`;
}
