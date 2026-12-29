import type { Session } from "next-auth";

import {
  CLIENT_HEADER,
  CLIENT_TYPE,
  GRAPHQL_ENDPOINT,
  GRAPHQL_SERVER_ENDPOINT,
  REST_ENDPOINT,
  PLATFORM_HEADER,
  PLATFORM_THEME_HEADER,
} from "@/lib/constants/api.constant";
import { LOGIN_ROUTE, REFRESH_MARGIN_MS } from "@/lib/constants/auth.constant";
import { announceLogout } from "@/lib/utils/auth-broadcast";
import { isTerminalAuthError } from "@/lib/utils/auth-errors";
import { platformFromPath } from "@/lib/utils/platform-path";
import type { AuthErrorCode } from "@/lib/types/auth";

const isServer = typeof window === "undefined";

async function resolvePlatform(explicit: string | null | undefined) {
  if (explicit !== undefined) return explicit;

  if (!isServer) return platformFromPath(window.location.pathname);

  try {
    const { headers } = await import("next/headers");
    return (await headers()).get(PLATFORM_HEADER);
  } catch {
    return null;
  }
}

async function resolveLocale(): Promise<string | null> {
  if (!isServer) return document.documentElement.lang || null;
  try {
    const { cookies } = await import("next/headers");
    return (await cookies()).get("locale")?.value ?? null;
  } catch {
    return null;
  }
}

export class ApiError extends Error {
  readonly code: AuthErrorCode | string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]> | string[];
  readonly details?: Record<string, unknown>;

  constructor(
    message: string,
    code: string,
    status: number,
    fieldErrors?: Record<string, string[]> | string[],
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.details = details;
  }
}

type GraphQLResponse<T> = {
  data?: T | null;
  errors?: {
    message: string;
    extensions?: {
      code?: string;
      statusCode?: number;
      errors?: Record<string, string[]> | string[];
      details?: Record<string, unknown>;
    };
  }[];
};

type RequestOptions = {
  token?: string | null;
  platform?: string | null;
  platformTheme?: string | null;
  signal?: AbortSignal;
};

export async function graphqlRequest<T>(
  document: string,
  variables?: Record<string, unknown>,
  options: RequestOptions = {},
): Promise<T> {
  const endpoint = isServer ? GRAPHQL_SERVER_ENDPOINT : GRAPHQL_ENDPOINT;
  const [platform, locale] = await Promise.all([resolvePlatform(options.platform), resolveLocale()]);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
    [CLIENT_HEADER]: CLIENT_TYPE,
    ...(locale ? { "x-locale": locale } : {}),
    ...(platform ? { [PLATFORM_HEADER]: platform } : {}),
    ...(options.platformTheme ? { [PLATFORM_THEME_HEADER]: options.platformTheme } : {}),
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
  };

  return parseResult<T>(await send(endpoint, headers, { query: document, variables }, options.signal));
}

type Operation = { query: string; variables?: Record<string, unknown> };
type RawResult = { status: number; ok: boolean; body: GraphQLResponse<unknown> | null };

async function send(endpoint: string, headers: Record<string, string>, payload: Operation, signal?: AbortSignal): Promise<RawResult> {
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError("تعذّر الاتصال بالخادم.", "NETWORK_ERROR" satisfies AuthErrorCode, 0);
  }
  const body = (await response.json().catch(() => null)) as GraphQLResponse<unknown> | null;
  return { status: response.status, ok: response.ok, body };
}

function parseResult<T>(result: RawResult): T {
  const { body, status, ok } = result;
  const failure = body?.errors?.[0];

  if (failure) {
    const error = new ApiError(
      failure.message || "حدث خطأ غير متوقّع.",
      failure.extensions?.code ?? "UNKNOWN",
      failure.extensions?.statusCode ?? status,
      failure.extensions?.errors,
      failure.extensions?.details,
    );
    announceBillingError(error);
    throw error;
  }

  if (!ok || !body?.data) {
    throw new ApiError("حدث خطأ غير متوقّع.", "UNKNOWN", status);
  }

  return body.data as T;
}

export const BILLING_ERROR_EVENT = "academyos:billing-error";
export const BILLING_CODES = new Set([
  "FEATURE_NOT_AVAILABLE",
  "LIMIT_REACHED",
  "QUOTA_EXHAUSTED",
  "SUBSCRIPTION_REQUIRED",
]);

function announceBillingError(error: ApiError): void {
  if (typeof window === "undefined" || !BILLING_CODES.has(error.code)) return;
  window.dispatchEvent(
    new CustomEvent(BILLING_ERROR_EVENT, {
      detail: { code: error.code, message: error.message, details: error.details ?? {} },
    }),
  );
}

let cached: { token: string; expiresAt: number } | null = null;

let sessionInFlight: Promise<Session | null> | null = null;

function pullSession(): Promise<Session | null> {
  sessionInFlight ??= import("next-auth/react")
    .then(({ getSession }) => getSession())
    .finally(() => {
      sessionInFlight = null;
    });
  return sessionInFlight;
}

let signingOut = false;

const FORCED_LOGOUT_KEY = "academyos:forced-logout";
// Stops a redirect loop when the session cookie cannot be cleared.
const FORCED_LOGOUT_WINDOW_MS = 10_000;

function recentlyForcedOut(): boolean {
  try {
    const last = Number(sessionStorage.getItem(FORCED_LOGOUT_KEY));
    if (last && Date.now() - last < FORCED_LOGOUT_WINDOW_MS) return true;
    sessionStorage.setItem(FORCED_LOGOUT_KEY, String(Date.now()));
  } catch {
  }
  return false;
}

export async function forceLogout(reason?: string) {
  if (isServer || signingOut) return;

  if (recentlyForcedOut()) {
    console.warn(`[auth] خروج إجباري متكرّر (${reason ?? "—"}) — اتوقّف عشان مايبقاش loop`);
    return;
  }

  signingOut = true;
  cached = null;

  announceLogout();

  const { signOut } = await import("next-auth/react");
  await signOut({
    redirectTo: reason
      ? `${LOGIN_ROUTE}?reason=${encodeURIComponent(reason)}`
      : LOGIN_ROUTE,
  });
}

async function resolveAccessToken(): Promise<string | null> {
  if (isServer) {
    const { auth } = await import("@/auth");
    const session = await auth();
    return session?.accessToken || null;
  }

  if (cached && Date.now() < cached.expiresAt - REFRESH_MARGIN_MS) {
    return cached.token;
  }

  const session = await pullSession();

  if (session?.error) {
    void forceLogout(session.error);
    return null;
  }

  if (!session?.accessToken) {
    cached = null;
    return null;
  }

  cached = { token: session.accessToken, expiresAt: session.accessTokenExpiresAt };
  return cached.token;
}

export function primeTokenCache(session: Session | null) {
  if (isServer || !session?.accessToken || session.error) return;
  if (cached && cached.expiresAt >= session.accessTokenExpiresAt) return;
  cached = { token: session.accessToken, expiresAt: session.accessTokenExpiresAt };
}

export function invalidateTokenCache() {
  cached = null;
}

export const publicRequest = <T>(
  document: string,
  variables?: Record<string, unknown>,
  signal?: AbortSignal,
) => graphqlRequest<T>(document, variables, { signal, platform: null });

export async function authedRequest<T>(
  document: string,
  variables?: Record<string, unknown>,
  options: {
    signal?: AbortSignal;
    retried?: boolean;
    platform?: string | null;
    platformTheme?: string | null;
  } = {},
): Promise<T> {
  const token = await resolveAccessToken();

  try {
    return await graphqlRequest<T>(document, variables, {
      token,
      platform: options.platform,
      platformTheme: options.platformTheme,
      signal: options.signal,
    });
  } catch (error) {
    if (!(error instanceof ApiError) || isServer) throw error;

    if (error.code === "TOKEN_EXPIRED" && !options.retried) {
      invalidateTokenCache();
      return authedRequest<T>(document, variables, { ...options, retried: true });
    }

    if (isTerminalAuthError(error.code) || error.code === "TOKEN_EXPIRED") {
      await forceLogout(error.code);
    }

    throw error;
  }
}

export async function authedStream(
  path: string,
  body: unknown,
  options: { signal?: AbortSignal; retried?: boolean; method?: "GET" | "POST"; headers?: Record<string, string> } = {},
): Promise<Response> {
  const token = await resolveAccessToken();
  const method = options.method ?? "POST";
  const [platform, locale] = await Promise.all([resolvePlatform(undefined), resolveLocale()]);

  let response: Response;
  try {
    response = await fetch(`${REST_ENDPOINT}${path}`, {
      method,
      headers: {
        ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
        [CLIENT_HEADER]: CLIENT_TYPE,
        ...(locale ? { "x-locale": locale } : {}),
        ...(platform ? { [PLATFORM_HEADER]: platform } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: method === "POST" ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ApiError("تعذّر الاتصال بالخادم.", "NETWORK_ERROR" satisfies AuthErrorCode, 0);
  }

  if (response.ok) return response;

  const failure = (await response.json().catch(() => null)) as { message?: string; code?: string; details?: Record<string, unknown> } | null;
  const error = new ApiError(failure?.message || "حدث خطأ غير متوقّع.", failure?.code ?? "UNKNOWN", response.status, undefined, failure?.details);

  if (error.code === "TOKEN_EXPIRED" && !options.retried) {
    invalidateTokenCache();
    return authedStream(path, body, { ...options, retried: true });
  }
  if (isTerminalAuthError(error.code) || error.code === "TOKEN_EXPIRED") {
    await forceLogout(error.code);
  }
  throw error;
}
