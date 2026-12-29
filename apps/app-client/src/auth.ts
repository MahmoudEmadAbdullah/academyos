import type { NextRequest } from "next/server";
import NextAuth, {
  CredentialsSignin,
  type DefaultSession,
  type NextAuthConfig,
} from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { activateStaffCode, login, logout, redeemImpersonation, refresh, register } from "@/lib/apis/auth.api";
import { parseAttribution } from "@/lib/utils/attribution";
import { ApiError } from "@/lib/apis/graphql-client";
import {
  FORGOT_PASSWORD_ROUTE,
  HOME_ROUTE,
  LOGIN_ROUTE,
  REFRESH_MARGIN_MS,
  REGISTER_ROUTE,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SEC,
  INVITE_ROUTE,
  IMPERSONATE_ROUTE,
  SCAN_ROUTE,
  ACTIVATE_ROUTE,
} from "@/lib/constants/auth.constant";
import { parseCookieHeader, readVaultEntry } from "@/lib/server/account-vault";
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
    case "ACCOUNT_BLOCKED":
    case "OTP_TOO_MANY_ATTEMPTS":
    case "OTP_INVALID":
    case "OTP_EXPIRED":
    case "OTP_NOT_VERIFIED":
    case "IDENTIFIER_ALREADY_USED":
    case "STAFF_ACCOUNT_EXISTS":
    case "INVITATION_NOT_FOUND":
    case "TEAM_CODE_LOCKED":
    case "NETWORK_ERROR":
      return error.code;
    default:
      return "INVALID_CREDENTIALS";
  }
}

function requestOrigin(request: NextRequest): string {
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return request.nextUrl.origin;

  const proto =
    request.headers.get("x-forwarded-proto") ??
    request.nextUrl.protocol.replace(":", "");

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
          sameSite: "lax",
          path: "/",
          secure: process.env.NODE_ENV === "production",
        },
      },
    },

    providers: [
      Credentials({
        credentials: {
          action: { label: "Action", type: "text" },
          accountId: { label: "Saved account", type: "text" },
          type: { label: "Identifier type", type: "text" },
          identifier: { label: "Identifier", type: "text" },
          country: { label: "Country", type: "text" },
          password: { label: "Password", type: "password" },
          token: { label: "Verified OTP token", type: "text" },
          fullname: { label: "Full name", type: "text" },
          gender: { label: "Gender", type: "text" },
          dateOfBirth: { label: "Date of birth", type: "text" },
          referralCode: { label: "Referral code", type: "text" },
          referralVia: { label: "Referral source", type: "text" },
          heardFrom: { label: "Heard from", type: "text" },
          segment: { label: "Customer segment", type: "text" },
          students: { label: "Students", type: "text" },
          attribution: { label: "Campaign attribution (JSON)", type: "text" },
          deviceId: { label: "Device ID", type: "text" },
          deviceName: { label: "Device name", type: "text" },
          code: { label: "Support session code", type: "text" },
        },

        authorize: async (raw, request) => {
          const parsed = loginCredentialsSchema.safeParse(raw);
          if (!parsed.success) throw new AcademyOSSignInError("INVALID_CREDENTIALS");

          const input = parsed.data;

          if (input.action === "switch") {
            const entry = await readVaultEntry(
              parseCookieHeader(request.headers.get("cookie")),
              input.accountId ?? "",
            );
            if (!entry) throw new AcademyOSSignInError("SESSION_EXPIRED");

            try {
              const result = await refresh(entry.refreshToken);
              if (!result.success || !result.tokens?.accessToken) {
                throw new AcademyOSSignInError("SESSION_EXPIRED");
              }
              return {
                id: entry.id,
                name: entry.name,
                email: entry.identifier || undefined,
                image: entry.image,
                accessToken: result.tokens.accessToken,
                refreshToken: result.tokens.refreshToken ?? entry.refreshToken,
                accessTokenExpiresAt: Date.now() + result.tokens.expiresIn * 1000,
                sessionId: entry.sessionId,
                sessionAbsoluteExpiresAt: entry.sessionAbsoluteExpiresAt,
              };
            } catch (error) {
              if (error instanceof AcademyOSSignInError) throw error;
              const network = error instanceof ApiError && error.code === "NETWORK_ERROR";
              throw new AcademyOSSignInError(network ? "NETWORK_ERROR" : "SESSION_EXPIRED");
            }
          }

          if (input.action === "impersonate") {
            if (!input.code) throw new AcademyOSSignInError("INVALID_CREDENTIALS");
            try {
              const result = await redeemImpersonation({
                code: input.code,
                context: { deviceId: input.deviceId, deviceName: "AcademyOS support session", platform: "WEB", useCookies: false },
              });
              return { ...toSessionUser(result), impersonating: true, supportPlatform: result.platform };
            } catch (error) {
              if (error instanceof AcademyOSSignInError) throw error;
              const network = error instanceof ApiError && error.code === "NETWORK_ERROR";
              throw new AcademyOSSignInError(network ? "NETWORK_ERROR" : "INVALID_CREDENTIALS");
            }
          }

          if (!input.password) throw new AcademyOSSignInError("INVALID_CREDENTIALS");
          const password = input.password;
          const context = {
            deviceId: input.deviceId,
            deviceName: input.deviceName || "AcademyOS Web",
            platform: "WEB" as const,
            useCookies: false,
          };

          try {
            if (input.action === "activate") {
              if (!input.code || !input.identifier || !input.fullname || !input.gender || !input.dateOfBirth) {
                throw new AcademyOSSignInError("IDENTIFIER_INVALID");
              }
              return toSessionUser(
                await activateStaffCode({
                  code: input.code,
                  identifier: input.identifier,
                  fullname: input.fullname,
                  password,
                  gender: input.gender,
                  dateOfBirth: input.dateOfBirth,
                  context,
                }),
              );
            }

            if (input.action === "register") {
              if (!input.token || !input.fullname || !input.gender || !input.dateOfBirth) {
                throw new AcademyOSSignInError("IDENTIFIER_INVALID");
              }
              return toSessionUser(
                await register({
                  token: input.token,
                  fullname: input.fullname,
                  password,
                  gender: input.gender,
                  dateOfBirth: input.dateOfBirth,
                  context,
                  ...(input.referralCode ? { referral: { code: input.referralCode, via: input.referralVia ?? "code" } } : {}),
                  attribution: signupAttribution(input),
                }),
              );
            }

            if (!input.identifier || !input.type) {
              throw new AcademyOSSignInError("INVALID_CREDENTIALS");
            }

            return toSessionUser(
              await login({
                identifier: input.identifier,
                password,
                type: input.type,
                country: input.type === "PHONE" ? input.country : undefined,
                context,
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
            impersonating: user.impersonating ?? false,
            supportPlatform: user.supportPlatform,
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
        session.impersonating = Boolean(token.impersonating);
        session.supportPlatform = token.supportPlatform;
        session.sessionAbsoluteExpiresAt = token.sessionAbsoluteExpiresAt;

        session.accessToken = token.error ? "" : token.accessToken;

        return session;
      },

      authorized: async ({ auth: session, request }) => {
        const { pathname } = request.nextUrl;

        if (pathname.startsWith("/api/auth")) return true;

        const isPublicRoute = [
          LOGIN_ROUTE,
          REGISTER_ROUTE,
          FORGOT_PASSWORD_ROUTE,
        ].some(
          (route) => pathname === route || pathname.startsWith(`${route}/`),
        );

        if (pathname.startsWith(`${INVITE_ROUTE}/`)) return true;

        if (pathname === IMPERSONATE_ROUTE) return true;

        if (pathname === ACTIVATE_ROUTE) return true;

        if (pathname === SCAN_ROUTE) return true;

        const isHealthy = Boolean(session?.accessToken) && !session?.error;
        const origin = requestOrigin(request);

        if (isPublicRoute) {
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

export const { handlers, signIn, signOut, auth } = NextAuth((request) =>
  buildConfig(Boolean(request)),
);

declare module "next-auth" {
  interface User {
    accessToken: string;
    refreshToken: string;
    accessTokenExpiresAt: number;
    sessionId: string;
    sessionAbsoluteExpiresAt: number;
    impersonating?: boolean;
    supportPlatform?: string;
  }
  interface Session {
    accessToken: string;
    accessTokenExpiresAt: number;
    sessionId: string;
    impersonating?: boolean;
    supportPlatform?: string;
    sessionAbsoluteExpiresAt?: number;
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
    impersonating?: boolean;
    supportPlatform?: string;
    error?: string;
  }
}

function signupAttribution(input: { attribution?: string; heardFrom?: string; segment?: string; students?: string }) {
  const attribution = parseAttribution(input.attribution);
  if (input.heardFrom) attribution.heardFrom = input.heardFrom;
  if (input.segment) attribution.segment = input.segment;
  if (input.students) attribution.students = input.students;
  return attribution;
}
