import type { Session } from "next-auth";

import {
  CLIENT_HEADER,
  CLIENT_TYPE,
  GRAPHQL_ENDPOINT,
  GRAPHQL_SERVER_ENDPOINT,
} from "@/lib/constants/api.constant";
import { LOGIN_ROUTE, REFRESH_MARGIN_MS } from "@/lib/constants/auth.constant";
import { announceLogout } from "@/lib/utils/auth-broadcast";
import { isTerminalAuthError } from "@/lib/utils/auth-errors";
import type { AuthErrorCode } from "@/lib/types/auth";

const isServer = typeof window === "undefined";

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
  signal?: AbortSignal;
};

async function resolveLocale(): Promise<string | null> {
  if (!isServer) return document.documentElement.lang || null;
  try {
    const { cookies } = await import("next/headers");
    return (await cookies()).get("locale")?.value ?? null;
  } catch {
    return null;
  }
}

export async function graphqlRequest<T>(
  document: string,
  variables?: Record<string, unknown>,
  options: RequestOptions = {},
): Promise<T> {
  const endpoint = isServer ? GRAPHQL_SERVER_ENDPOINT : GRAPHQL_ENDPOINT;
  const locale = await resolveLocale();

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        [CLIENT_HEADER]: CLIENT_TYPE,
        ...(locale ? { "x-locale": locale } : {}),
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: JSON.stringify({ query: document, variables }),
      cache: "no-store",
      signal: options.signal,
    });
  } catch {
    throw new ApiError(
      "تعذّر الاتصال بالخادم.",
      "NETWORK_ERROR" satisfies AuthErrorCode,
      0,
    );
  }

  const body = (await response.json().catch(() => null)) as GraphQLResponse<T> | null;
  const failure = body?.errors?.[0];

  if (failure) {
    const error = new ApiError(
      failure.message || "حدث خطأ غير متوقّع.",
      failure.extensions?.code ?? "UNKNOWN",
      failure.extensions?.statusCode ?? response.status,
      failure.extensions?.errors,
      failure.extensions?.details,
    );
    throw error;
  }

  if (!response.ok || !body?.data) {
    throw new ApiError("حدث خطأ غير متوقّع.", "UNKNOWN", response.status);
  }

  return body.data;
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

export function invalidateTokenCache() {
  cached = null;
}

export const publicRequest = <T>(
  document: string,
  variables?: Record<string, unknown>,
  signal?: AbortSignal,
) => graphqlRequest<T>(document, variables, { signal });

export async function authedRequest<T>(
  document: string,
  variables?: Record<string, unknown>,
  options: {
    signal?: AbortSignal;
    retried?: boolean;
  } = {},
): Promise<T> {
  const token = await resolveAccessToken();

  try {
    return await graphqlRequest<T>(document, variables, {
      token,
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
