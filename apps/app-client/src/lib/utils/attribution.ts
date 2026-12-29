import type { NextRequest, NextResponse } from "next/server";
import {
  MARKETING_AD_ID_KEYS,
  MARKETING_ATTRIBUTION_COOKIE as ATTRIBUTION_COOKIE,
  MARKETING_CLICK_COOKIE as CLICK_COOKIE,
} from "@academyos/constants";

export { ATTRIBUTION_COOKIE, CLICK_COOKIE };

const CLICK_PARAM = "eec";
const CTA_PARAM = "cta";
const MAX_AGE_SEC = 90 * 24 * 60 * 60;
const TAG_KEYS = ["source", "medium", "campaign", "content", "term"] as const;
const VALUE_MAX = 120;
const CLICK_ID = /^[a-f0-9]{24}$/;

type Tag = Partial<Record<(typeof TAG_KEYS)[number], string>>;

interface AttributionCookie {
  f?: Tag;
  l?: Tag;
  la?: number;
  c?: string;
  lp?: string;
  r?: string;
  ad?: Record<string, string>;
  p?: string;
}

export interface SignupAttributionInput {
  last?: Tag;
  first?: Tag;
  lastAt?: number;
  click?: string;
  landing?: string;
  referrer?: string;
  adIds?: { key: string; value: string }[];
  page?: { kind: string; slug: string; cta?: string };
  heardFrom?: string;
  segment?: string;
  students?: string;
  subject?: string;
}

const clip = (value: string | null) => (value ? value.trim().slice(0, VALUE_MAX) : "");

function read(raw: string | undefined | null): AttributionCookie {
  if (!raw) return {};
  try {
    const value = JSON.parse(decodeURIComponent(raw));
    return value && typeof value === "object" ? (value as AttributionCookie) : {};
  } catch {
    return {};
  }
}

export function captureAttribution(request: NextRequest, response: NextResponse): NextResponse {
  const params = request.nextUrl.searchParams;
  const tag: Tag = {};
  for (const key of TAG_KEYS) {
    const value = clip(params.get(`utm_${key}`));
    if (value) tag[key] = value;
  }
  const tagged = Boolean(tag.source || tag.campaign);
  const click = params.get(CLICK_PARAM);
  const validClick = click && CLICK_ID.test(click) ? click : null;
  const cta = clip(params.get(CTA_PARAM)).toLowerCase();
  const validCta = /^[a-z0-9-]{1,30}(\.[a-z0-9-]{1,40})?$/.test(cta) ? cta : null;
  if (!tagged && !validClick && !validCta) return response;

  const current = read(request.cookies.get(ATTRIBUTION_COOKIE)?.value);
  const next: AttributionCookie = { ...current };
  if (tagged || validClick) {
    if (tagged) {
      next.l = tag;
      if (!current.f) next.f = tag;
    }
    next.la = Date.now();
    if (validClick) next.c = validClick;
    next.lp = request.nextUrl.pathname.slice(0, 150);
    const ad: Record<string, string> = {};
    for (const key of MARKETING_AD_ID_KEYS) {
      const value = clip(params.get(key));
      if (value) ad[key] = value;
    }
    if (Object.keys(ad).length) next.ad = ad;
    else delete next.ad;
  }
  if (validCta) next.p = validCta;

  response.cookies.set(ATTRIBUTION_COOKIE, encodeURIComponent(JSON.stringify(next)), {
    maxAge: MAX_AGE_SEC,
    path: "/",
    sameSite: "lax",
    domain: process.env.REFERRAL_COOKIE_DOMAIN || undefined,
  });
  return response;
}

export function attributionFromCookies(attribution: string | undefined, click: string | undefined): SignupAttributionInput {
  const value = read(attribution);
  const input: SignupAttributionInput = {};
  if (value.l) input.last = value.l;
  if (value.f) input.first = value.f;
  if (typeof value.la === "number") input.lastAt = value.la;
  const clickId = value.c ?? click;
  if (clickId && CLICK_ID.test(clickId)) input.click = clickId;
  if (value.lp) input.landing = value.lp;
  if (value.r) input.referrer = value.r;
  if (value.ad) input.adIds = Object.entries(value.ad).map(([key, id]) => ({ key, value: String(id) }));
  if (value.p) {
    const [slug, cta] = value.p.includes(".") ? value.p.split(".", 2) : ["unknown", value.p];
    input.page = { kind: "landing", slug, ...(cta ? { cta } : {}) };
  }
  return input;
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index <= 0 || part.slice(0, index).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function readBrowserAttribution(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const attribution = attributionFromCookies(readCookie(document.cookie, ATTRIBUTION_COOKIE), readCookie(document.cookie, CLICK_COOKIE));
  return Object.keys(attribution).length ? JSON.stringify(attribution) : undefined;
}

export function parseAttribution(raw: string | undefined): SignupAttributionInput {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as SignupAttributionInput) : {};
  } catch {
    return {};
  }
}
