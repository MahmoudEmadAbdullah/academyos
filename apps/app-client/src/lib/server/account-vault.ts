import { decode, encode } from "next-auth/jwt";

import {
  ACCOUNT_VAULT_COOKIE_PREFIX,
  ACCOUNT_VAULT_MAX,
  SESSION_MAX_AGE_SEC,
} from "@/lib/constants/auth.constant";
import type { PublicAccount } from "@/lib/types/saved-account";

export type VaultEntry = {
  id: string;
  name: string;
  identifier: string;
  image?: string;
  refreshToken: string;
  sessionId: string;
  sessionAbsoluteExpiresAt: number;
};

const SALT = "academyos-account-vault";
const MAX_IMAGE_LENGTH = 300;

const secret = () => {
  const value = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET is not set");
  return value;
};

export const vaultCookieName = (id: string) => `${ACCOUNT_VAULT_COOKIE_PREFIX}${id}`;

export const vaultCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

export const isAccountId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);

export async function sealEntry(entry: VaultEntry): Promise<{ value: string; maxAge: number }> {
  const remaining = Math.floor((entry.sessionAbsoluteExpiresAt - Date.now()) / 1000);
  const maxAge = Math.max(60, Math.min(remaining, SESSION_MAX_AGE_SEC));
  const image = entry.image && entry.image.length <= MAX_IMAGE_LENGTH ? entry.image : undefined;
  const value = await encode({ token: { ...entry, image }, secret: secret(), salt: SALT, maxAge });
  return { value, maxAge };
}

async function openEntry(value: string): Promise<VaultEntry | null> {
  try {
    const payload = (await decode({ token: value, secret: secret(), salt: SALT })) as Partial<VaultEntry> | null;
    if (!payload || !isAccountId(payload.id) || !payload.refreshToken || !payload.sessionId) return null;
    if (!payload.sessionAbsoluteExpiresAt || Date.now() >= payload.sessionAbsoluteExpiresAt) return null;
    return {
      id: payload.id,
      name: payload.name ?? "",
      identifier: payload.identifier ?? "",
      image: payload.image,
      refreshToken: payload.refreshToken,
      sessionId: payload.sessionId,
      sessionAbsoluteExpiresAt: payload.sessionAbsoluteExpiresAt,
    };
  } catch {
    return null;
  }
}

type CookiePair = { name: string; value: string };

export async function readVault(cookies: CookiePair[]): Promise<VaultEntry[]> {
  const entries: VaultEntry[] = [];
  for (const cookie of cookies) {
    if (!cookie.name.startsWith(ACCOUNT_VAULT_COOKIE_PREFIX)) continue;
    const entry = await openEntry(cookie.value);
    if (entry && vaultCookieName(entry.id) === cookie.name) entries.push(entry);
  }
  return entries.slice(0, ACCOUNT_VAULT_MAX);
}

export async function readVaultEntry(cookies: CookiePair[], id: string): Promise<VaultEntry | null> {
  if (!isAccountId(id)) return null;
  const cookie = cookies.find((item) => item.name === vaultCookieName(id));
  if (!cookie) return null;
  const entry = await openEntry(cookie.value);
  return entry && entry.id === id ? entry : null;
}

export const toPublicAccount = ({ id, name, identifier, image }: VaultEntry): PublicAccount => ({
  id,
  name,
  identifier,
  image,
});

export function parseCookieHeader(header: string | null): CookiePair[] {
  if (!header) return [];
  return header.split(";").flatMap((part) => {
    const index = part.indexOf("=");
    if (index < 0) return [];
    const name = part.slice(0, index).trim();
    try {
      return [{ name, value: decodeURIComponent(part.slice(index + 1).trim()) }];
    } catch {
      return [];
    }
  });
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
