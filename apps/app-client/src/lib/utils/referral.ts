export const REFERRAL_PARAM = "ref";
export const REFERRAL_COOKIE = "academyos_ref";
const MAX_AGE_SEC = 30 * 24 * 60 * 60;

export function normalizeReferralCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const code = raw.trim().replace(/[\s\-_]/g, "").toUpperCase();
  return /^[A-Z0-9]{4,16}$/.test(code) ? code : null;
}

export function rememberReferral(code: string): void {
  document.cookie = `${REFERRAL_COOKIE}=${encodeURIComponent(code)}; max-age=${MAX_AGE_SEC}; path=/; samesite=lax`;
}

export function readReferral(): string | null {
  if (typeof document === "undefined") return null;
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${REFERRAL_COOKIE}=`));
  return normalizeReferralCode(entry ? decodeURIComponent(entry.slice(REFERRAL_COOKIE.length + 1)) : null);
}

export function forgetReferral(): void {
  document.cookie = `${REFERRAL_COOKIE}=; max-age=0; path=/; samesite=lax`;
}
