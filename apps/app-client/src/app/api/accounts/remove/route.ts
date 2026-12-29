import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { logout, refresh } from "@/lib/apis/auth.api";
import { SESSION_COOKIE_NAME } from "@/lib/constants/auth.constant";
import {
  isAccountId,
  isSameOrigin,
  readVaultEntry,
  vaultCookieName,
  vaultCookieOptions,
} from "@/lib/server/account-vault";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ ok: false }, { status: 403 });

  const body = (await request.json().catch(() => null)) as { id?: unknown; current?: unknown } | null;
  const response = NextResponse.json({ ok: true });

  if (body?.current === true) {
    const token = await getToken({
      req: request,
      secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
      cookieName: SESSION_COOKIE_NAME,
      salt: SESSION_COOKIE_NAME,
      secureCookie: process.env.NODE_ENV === "production",
    });
    if (isAccountId(token?.sub)) {
      response.cookies.set(vaultCookieName(token.sub), "", { ...vaultCookieOptions, maxAge: 0 });
    }
    return response;
  }

  if (!isAccountId(body?.id)) return NextResponse.json({ ok: false }, { status: 400 });

  const entry = await readVaultEntry(request.cookies.getAll(), body.id);
  response.cookies.set(vaultCookieName(body.id), "", { ...vaultCookieOptions, maxAge: 0 });

  if (entry) {
    try {
      const result = await refresh(entry.refreshToken);
      if (result.success && result.tokens?.accessToken) await logout(result.tokens.accessToken);
    } catch {
    }
  }

  return response;
}
