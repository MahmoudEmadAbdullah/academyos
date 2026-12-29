import type { JWT } from "@auth/core/jwt";

import { refresh } from "@/lib/apis/auth.api";
import { ApiError } from "@/lib/apis/graphql-client";

const inFlight = new Map<string, Promise<JWT>>();

export function refreshTokenSet(token: JWT): Promise<JWT> {
  const key = token.sessionId || token.refreshToken;
  if (!key) return Promise.resolve({ ...token, error: "REFRESH_INVALID" });

  const running = inFlight.get(key);
  if (running) return running;

  const task = rotate(token).finally(() => inFlight.delete(key));
  inFlight.set(key, task);
  return task;
}

async function rotate(token: JWT): Promise<JWT> {
  if (!token.refreshToken) return { ...token, error: "REFRESH_INVALID" };

  try {
    const result = await refresh(token.refreshToken);

    if (!result.success || !result.tokens?.accessToken) {
      return { ...token, error: "REFRESH_INVALID" };
    }

    return {
      ...token,
      accessToken: result.tokens.accessToken,
      accessTokenExpiresAt: Date.now() + result.tokens.expiresIn * 1000,
      refreshToken: result.tokens.refreshToken ?? token.refreshToken,
      error: undefined,
    };
  } catch (error) {
    if (error instanceof ApiError && error.code === "NETWORK_ERROR") {
      return token;
    }
    return {
      ...token,
      error: error instanceof ApiError ? error.code : "REFRESH_INVALID",
    };
  }
}
