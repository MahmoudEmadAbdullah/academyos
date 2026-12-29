import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

import { ACCOUNT_VAULT_MAX, SESSION_COOKIE_NAME } from "@/lib/constants/auth.constant";
import {
  isAccountId,
  isSameOrigin,
  readVault,
  sealEntry,
  vaultCookieName,
  vaultCookieOptions,
} from "@/lib/server/account-vault";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ ok: false }, { status: 403 });

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    cookieName: SESSION_COOKIE_NAME,
    salt: SESSION_COOKIE_NAME,
    secureCookie: process.env.NODE_ENV === "production",
  });

  if (token?.impersonating) return NextResponse.json({ ok: false }, { status: 409 });

  const response = NextResponse.json({ ok: true });
  const parkable =
    token && !token.error && isAccountId(token.sub) && token.refreshToken && token.sessionId && token.sessionAbsoluteExpiresAt;

  if (parkable) {
    const others = (await readVault(request.cookies.getAll())).filter((entry) => entry.id !== token.sub);
    for (const dropped of others.slice(ACCOUNT_VAULT_MAX - 1)) {
      response.cookies.set(vaultCookieName(dropped.id), "", { ...vaultCookieOptions, maxAge: 0 });
    }

    const { value, maxAge } = await sealEntry({
      id: token.sub as string,
      name: token.name ?? "",
      identifier: token.email ?? "",
      image: token.picture ?? undefined,
      refreshToken: token.refreshToken,
      sessionId: token.sessionId,
      sessionAbsoluteExpiresAt: token.sessionAbsoluteExpiresAt,
    });
    response.cookies.set(vaultCookieName(token.sub as string), value, { ...vaultCookieOptions, maxAge });
  }

  for (const cookie of request.cookies.getAll()) {
    if (cookie.name === SESSION_COOKIE_NAME || cookie.name.startsWith(`${SESSION_COOKIE_NAME}.`)) {
      response.cookies.set(cookie.name, "", { ...vaultCookieOptions, maxAge: 0 });
    }
  }

  return response;
}
