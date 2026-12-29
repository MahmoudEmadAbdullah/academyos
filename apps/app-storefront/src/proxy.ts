import { NextResponse, type NextRequest } from 'next/server';
import { ACCOUNT_LOGIN_SLUG, ACCOUNT_PHONE_SLUG, PREVIEW_COOKIE, PREVIEW_EXIT, RETURN_TO_COOKIE, isInternalPath } from '@/lib/routes';
import { LOCALE_COOKIE, LOCALE_HEADER, PATH_HEADER, SEARCH_HEADER, isLocale, splitLocalePrefix } from '@/lib/i18n/config';
import { DEVICE_COOKIE } from '@/lib/visitor-ip';

const ACCESS_COOKIE = 'academyos_student';
const REFRESH_COOKIE = 'academyos_student_refresh';

const SKEW_SEC = 60;

const REFRESH_MUTATION = `
  mutation RefreshStudentSession($refreshToken: String) {
    refreshStudentSession(refreshToken: $refreshToken) {
      tokens { accessToken refreshToken expiresIn }
    }
  }
`;

export default async function proxy(request: NextRequest) {
  const leaving = leavePreview(request);
  if (leaving) return leaving;

  const route = localeRoute(request);
  const response = withPreview(request, withReturnTo(request, route.path, await session(request, route)));
  return withDevice(request, withLocaleCookie(request, response, route));
}

const DEVICE_MAX_AGE_SEC = 60 * 60 * 24 * 730;

function withDevice(request: NextRequest, response: NextResponse): NextResponse {
  if (request.cookies.get(DEVICE_COOKIE)?.value) return response;
  const id = crypto.randomUUID();
  request.cookies.set(DEVICE_COOKIE, id);
  response.cookies.set(DEVICE_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure(request),
    path: '/',
    maxAge: DEVICE_MAX_AGE_SEC,
  });
  return response;
}

interface LocaleRoute {
  locale: string | null;
  path: string;
  prefixed: boolean;
}

function localeRoute(request: NextRequest): LocaleRoute {
  const { locale, path } = splitLocalePrefix(request.nextUrl.pathname);
  if (locale) return { locale, path, prefixed: true };
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  return { locale: isLocale(saved) ? saved : null, path, prefixed: false };
}

function forward(request: NextRequest, route: LocaleRoute): NextResponse {
  const headers = new Headers(request.headers);
  headers.set(PATH_HEADER, route.path);
  const search = new URLSearchParams(request.nextUrl.search);
  search.delete('preview');
  const query = search.toString();
  if (query) headers.set(SEARCH_HEADER, `?${query}`);
  else headers.delete(SEARCH_HEADER);
  if (route.locale) headers.set(LOCALE_HEADER, route.locale);
  else headers.delete(LOCALE_HEADER);

  if (!route.prefixed) return NextResponse.next({ request: { headers } });
  const url = request.nextUrl.clone();
  url.pathname = route.path;
  return NextResponse.rewrite(url, { request: { headers } });
}

function withLocaleCookie(request: NextRequest, response: NextResponse, route: LocaleRoute): NextResponse {
  if (!route.prefixed || !route.locale || request.cookies.get(LOCALE_COOKIE)?.value === route.locale) return response;
  response.cookies.set(LOCALE_COOKIE, route.locale, {
    sameSite: 'lax',
    secure: isSecure(request),
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return response;
}

const PREVIEW_MAX_AGE_SEC = 60 * 60 * 8;

function withPreview(request: NextRequest, response: NextResponse): NextResponse {
  const token = request.nextUrl.searchParams.get('preview');
  if (!token) return response;

  response.cookies.set(PREVIEW_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure(request),
    path: '/',
    maxAge: PREVIEW_MAX_AGE_SEC,
  });
  return response;
}

function leavePreview(request: NextRequest): NextResponse | null {
  if (request.nextUrl.searchParams.get('preview') !== PREVIEW_EXIT) return null;

  const url = request.nextUrl.clone();
  url.searchParams.delete('preview');
  const response = NextResponse.redirect(url);
  response.cookies.delete(PREVIEW_COOKIE);
  return response;
}

async function session(request: NextRequest, route: LocaleRoute): Promise<NextResponse> {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!access && !refresh) return forward(request, route);

  if (access && !isExpiring(access)) return forward(request, route);

  if (!refresh) return clearedResponse(request, route);

  const tokens = await refreshTokens(refresh);
  if (!tokens) return clearedResponse(request, route);

  request.cookies.set(ACCESS_COOKIE, tokens.accessToken);
  if (tokens.refreshToken) request.cookies.set(REFRESH_COOKIE, tokens.refreshToken);

  const response = forward(request, route);
  const secure = isSecure(request);

  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions(secure));
  if (tokens.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, cookieOptions(secure));
  }

  return response;
}

interface Tokens {
  accessToken: string;
  refreshToken?: string | null;
  expiresIn: number;
}

async function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  const endpoint = process.env.ACADEMYOS_API_URL;
  if (!endpoint) return null;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: REFRESH_MUTATION,
        variables: { refreshToken },
      }),
      cache: 'no-store',
    });

    if (!response.ok) return null;

    const body = (await response.json()) as {
      data?: { refreshStudentSession?: { tokens: Tokens } };
      errors?: unknown[];
    };

    if (body.errors?.length) return null;

    return body.data?.refreshStudentSession?.tokens ?? null;
  } catch {
    return null;
  }
}

function clearedResponse(request: NextRequest, route: LocaleRoute): NextResponse {
  request.cookies.delete(ACCESS_COOKIE);
  request.cookies.delete(REFRESH_COOKIE);
  const response = forward(request, route);

  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);

  return response;
}

const cookieOptions = (secure: boolean) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure,
  path: '/',
  maxAge: 60 * 60 * 24 * 30,
});

function isSecure(request: NextRequest): boolean {
  const proto = request.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';

  return request.nextUrl.protocol === 'https:';
}

function isExpiring(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    if (!payload) return true;

    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const { exp } = JSON.parse(json) as { exp?: number };
    if (!exp) return true;

    return exp - SKEW_SEC <= Math.floor(Date.now() / 1000);
  } catch {
    return true;
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|theme-assets|favicon.ico|api/).*)'],
};

const RETURN_TO_PAGES = [ACCOUNT_LOGIN_SLUG, ACCOUNT_PHONE_SLUG];

function withReturnTo(request: NextRequest, path: string, response: NextResponse): NextResponse {
  if (!RETURN_TO_PAGES.includes(path)) return response;

  const next = request.nextUrl.searchParams.get('next');
  if (!next || !isInternalPath(next)) return response;

  response.cookies.set(RETURN_TO_COOKIE, next, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isSecure(request),
    path: '/',
    maxAge: 60 * 15,
  });
  return response;
}
