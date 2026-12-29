import type { NextRequest, NextResponse } from "next/server";

export const ATTRIBUTION_COOKIE = "academyos_attr";
export const CLICK_PARAM = "eec";
const MAX_AGE_SEC = 90 * 24 * 60 * 60;
const TAG_KEYS = ["source", "medium", "campaign", "content", "term"] as const;
const AD_ID_KEYS = ["fbclid", "gclid", "gbraid", "wbraid", "ttclid", "msclkid", "sccid", "twclid"] as const;
const VALUE_MAX = 120;

type Tag = Partial<Record<(typeof TAG_KEYS)[number], string>>;

export interface AttributionCookie {
  f?: Tag;
  l?: Tag;
  la?: number;
  c?: string;
  lp?: string;
  r?: string;
  ad?: Record<string, string>;
  p?: string;
}

const clip = (value: string | null) => (value ? value.trim().slice(0, VALUE_MAX) : "");

export function readAttribution(raw: string | undefined | null): AttributionCookie {
  if (!raw) return {};
  try {
    const value = JSON.parse(decodeURIComponent(raw));
    return value && typeof value === "object" ? (value as AttributionCookie) : {};
  } catch {
    return {};
  }
}

function tagFrom(params: URLSearchParams): Tag | null {
  const tag: Tag = {};
  for (const key of TAG_KEYS) {
    const value = clip(params.get(`utm_${key}`));
    if (value) tag[key] = value;
  }
  return tag.source || tag.campaign ? tag : null;
}

function externalReferrer(request: NextRequest): string | null {
  const referer = request.headers.get("referer");
  if (!referer) return null;
  try {
    const host = new URL(referer).hostname.toLowerCase();
    const own = request.nextUrl.hostname.toLowerCase();
    const root = (process.env.REFERRAL_COOKIE_DOMAIN || own).replace(/^\./, "");
    return host === own || host.endsWith(`.${root}`) || host === root ? null : host;
  } catch {
    return null;
  }
}

export function captureAttribution(request: NextRequest, response: NextResponse): NextResponse {
  const params = request.nextUrl.searchParams;
  const tag = tagFrom(params);
  const click = params.get(CLICK_PARAM);
  const validClick = click && /^[a-f0-9]{24}$/.test(click) ? click : null;
  if (!tag && !validClick) return response;

  const current = readAttribution(request.cookies.get(ATTRIBUTION_COOKIE)?.value);
  const next: AttributionCookie = { ...current };
  if (tag) {
    next.l = tag;
    if (!current.f) next.f = tag;
  }
  next.la = Date.now();
  if (validClick) next.c = validClick;
  next.lp = request.nextUrl.pathname.slice(0, 150);
  const referrer = externalReferrer(request);
  if (referrer) next.r = referrer;
  const ad: Record<string, string> = {};
  for (const key of AD_ID_KEYS) {
    const value = clip(params.get(key));
    if (value) ad[key] = value;
  }
  if (Object.keys(ad).length) next.ad = ad;
  else delete next.ad;

  response.cookies.set(ATTRIBUTION_COOKIE, encodeURIComponent(JSON.stringify(next)), {
    maxAge: MAX_AGE_SEC,
    path: "/",
    sameSite: "lax",
    domain: process.env.REFERRAL_COOKIE_DOMAIN || undefined,
  });
  return response;
}
