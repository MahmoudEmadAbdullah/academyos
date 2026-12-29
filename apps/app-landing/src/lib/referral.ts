import type { NextRequest, NextResponse } from "next/server";

import { relayHeaders, visitorIp } from "./visitor-ip";

export const REFERRAL_PARAM = "ref";
export const REFERRAL_COOKIE = "academyos_ref";
const MAX_AGE_SEC = 30 * 24 * 60 * 60;

const LOCAL_API = "http://localhost:4000/graphql";
const API_URL = process.env.ACADEMYOS_API_URL || (process.env.NODE_ENV === "development" ? LOCAL_API : "");

export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().replace(/[\s\-_]/g, "").toUpperCase();
  return /^[A-Z0-9]{4,16}$/.test(code) ? code : null;
}

export function captureReferral(request: NextRequest, response: NextResponse): NextResponse {
  const code = normalizeReferralCode(request.nextUrl.searchParams.get(REFERRAL_PARAM));
  if (!code) return response;

  response.cookies.set(REFERRAL_COOKIE, code, {
    maxAge: MAX_AGE_SEC,
    path: "/",
    sameSite: "lax",
    domain: process.env.REFERRAL_COOKIE_DOMAIN || undefined,
  });

  if (API_URL) {
    void fetch(API_URL, {
      method: "POST",
      headers: { "content-type": "application/json", ...relayHeaders(visitorIp(request.headers)) },
      body: JSON.stringify({
        query: "mutation TrackAffiliateClick($code: String!) { trackAffiliateClick(code: $code) { success } }",
        variables: { code },
      }),
      cache: "no-store",
    }).catch(() => undefined);
  }
  return response;
}
