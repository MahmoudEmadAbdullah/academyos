import type { NextRequest } from "next/server";
import NextAuth, { CredentialsSignin, type DefaultSession, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { login, logout } from "@/lib/apis/auth.api";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  HOME_ROUTE,
  LOGIN_ROUTE,
  REFRESH_MARGIN_MS,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
} from "@/lib/constants/auth.constant";
import { refreshTokenSet } from "@/lib/server/refresh-token-set";
import { loginCredentialsSchema } from "@/lib/schemes/auth.schema";
import { encodeLoginCode } from "@/lib/utils/auth-errors";
import type { AuthErrorCode, AuthResult } from "@/lib/types/auth";

class AcademyOSSignInError extends CredentialsSignin {
  constructor(code: string) {
    super();
    this.code = code;
  }
}

function toLoginCode(error: unknown): AuthErrorCode {
  if (!(error instanceof ApiError)) return "UNKNOWN";
  switch (error.code) {
    case "NOT_ADMIN":
    case "ACCOUNT_BLOCKED":
    case "NETWORK_ERROR":
      return error.code;
    default:
      return "INVALID_CREDENTIALS";
  }
}

function requestOrigin(request: NextRequest): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return request.nextUrl.origin;

  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return `${proto}://${host}`;
}

function toSessionUser(result: AuthResult) {
  if (!result.success || !result.tokens?.accessToken) {
    throw new AcademyOSSignInError("INVALID_CREDENTIALS");
  }

  if (!result.tokens.refreshToken) {
    throw new AcademyOSSignInError("REFRESH_INVALID");
  }

  return {
    id: result.user._id,
    name: result.user.fullname,
    email: result.user.email ?? result.user.phone ?? undefined,
    image: result.user.avatarUrl ?? undefined,
    accessToken: result.tokens.accessToken,
    refreshToken: result.tokens.refreshToken,
    accessTokenExpiresAt: Date.now() + result.tokens.expiresIn * 1000,
    sessionId: result.session.id,
    sessionAbsoluteExpiresAt: new Date(result.session.absoluteExpiresAt).getTime(),
  };
}

function buildConfig(canPersistCookies: boolean): NextAuthConfig {
  return {
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    session: { strategy: "jwt", maxAge: SESSION_MAX_AGE_SEC },
    pages: { signIn: LOGIN_ROUTE },
    trustHost: true,

    cookies: {
      sessionToken: {
        name: SESSION_COOKIE_NAME,
        options: {
          httpOnly: true,
          sameSite: "strict",
          path: "/",
          secure: process.env.NODE_ENV === "production",
        },
      },
    },

    providers: [
      Credentials({
        credentials: {
          type: { label: "Identifier type", type: "text" },
          identifier: { label: "Identifier", type: "text" },
          country: { label: "Country", type: "text" },
          password: { label: "Password", type: "password" },
          deviceId: { label: "Device ID", type: "text" },
          deviceName: { label: "Device name", type: "text" },
        },

        authorize: async (raw) => {
          const parsed = loginCredentialsSchema.safeParse(raw);
          if (!parsed.success) throw new AcademyOSSignInError("INVALID_CREDENTIALS");

          const input = parsed.data;

          try {
            return toSessionUser(
              await login({
                identifier: input.identifier,
                password: input.password,
                type: input.type,
                country: input.type === "PHONE" ? input.country : undefined,
                context: {
                  deviceId: input.deviceId,
                  deviceName: input.deviceName || "AcademyOS Admin",
                  platform: "WEB",
                  useCookies: false,
                },
              }),
            );
          } catch (error) {
            if (error instanceof AcademyOSSignInError) throw error;
            throw new AcademyOSSignInError(encodeLoginCode(toLoginCode(error)));
          }
        },
      }),
    ],

    callbacks: {
      jwt: async ({ token, user }) => {
        if (user) {
          return {
            ...token,
            accessToken: user.accessToken,
            refreshToken: user.refreshToken,
            accessTokenExpiresAt: user.accessTokenExpiresAt,
            sessionId: user.sessionId,
            sessionAbsoluteExpiresAt: user.sessionAbsoluteExpiresAt,
            error: undefined,
          };
        }

        if (token.error) return token;

        if (!token.refreshToken || !token.sessionAbsoluteExpiresAt) {
          return { ...token, error: "SESSION_EXPIRED" };
        }

        if (Date.now() >= token.sessionAbsoluteExpiresAt) {
          return { ...token, error: "SESSION_EXPIRED" };
        }

        if (Date.now() < token.accessTokenExpiresAt - REFRESH_MARGIN_MS) {
          return token;
        }

        if (!canPersistCookies) return token;

        return refreshTokenSet(token);
      },

      session: async ({ session, token }) => {
        session.error = token.error;
        session.accessTokenExpiresAt = token.accessTokenExpiresAt;
        session.sessionId = token.sessionId;

        session.accessToken = token.error ? "" : token.accessToken;

        return session;
      },

      authorized: async ({ auth: session, request }) => {
        const { pathname } = request.nextUrl;

        if (pathname.startsWith("/api/auth")) return true;

        const isLogin = pathname === LOGIN_ROUTE || pathname.startsWith(`${LOGIN_ROUTE}/`);
        const isHealthy = Boolean(session?.accessToken) && !session?.error;
        const origin = requestOrigin(request);

        if (isLogin) {
          return isHealthy ? Response.redirect(new URL(HOME_ROUTE, origin)) : true;
        }

        if (isHealthy) return true;

        const redirectUrl = new URL(LOGIN_ROUTE, origin);
        if (session?.error) redirectUrl.searchParams.set("reason", session.error);
        return Response.redirect(redirectUrl);
      },
    },

    events: {
      signOut: async (message) => {
        const accessToken = "token" in message ? message.token?.accessToken : null;
        if (!accessToken) return;
        try {
          await logout(accessToken);
        } catch {
        }
      },
    },
  };
}

export const { handlers, signIn, signOut, auth } = NextAuth((request) => buildConfig(Boolean(request)));

declare module "next-auth" {
  interface User {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt: number;
    sessionId: string;
    sessionAbsoluteExpiresAt: number;
  }
  interface Session {
    accessToken: string;
    accessTokenExpiresAt: number;
    sessionId: string;
    error?: string;
    user: { id: string } & DefaultSession["user"];
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt: number;
    sessionId: string;
    sessionAbsoluteExpiresAt: number;
    error?: string;
  }
}
