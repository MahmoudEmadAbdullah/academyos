import type { AuthErrorCode } from "@/lib/types/auth";

const MESSAGES: Record<AuthErrorCode, string> = {
  TOKEN_MISSING: "الجلسة غير موجودة. سجّل الدخول من جديد.",
  TOKEN_EXPIRED: "انتهت صلاحية الجلسة. سجّل الدخول من جديد.",
  TOKEN_INVALID: "الجلسة غير صالحة. سجّل الدخول من جديد.",
  SESSION_REVOKED: "تم إنهاء الجلسة من جهاز آخر. سجّل الدخول من جديد.",
  SESSION_EXPIRED: "انتهت مدّة الجلسة. سجّل الدخول من جديد.",
  REFRESH_INVALID: "تعذّر تجديد الجلسة. سجّل الدخول من جديد.",
  REFRESH_REUSE_DETECTED: "تم إنهاء جلستك لأسباب أمنية. يُرجى تسجيل الدخول من جديد.",
  ADMIN_SESSION_REQUIRED: "يُرجى تسجيل الدخول من لوحة الإدارة.",
  ACCOUNT_BLOCKED: "حسابك موقوف. يُرجى التواصل مع مشرف آخر.",
  NOT_ADMIN: "هذا الحساب ليس لديه صلاحيات إدارية.",
  INVALID_CREDENTIALS: "بيانات الدخول غير صحيحة.",
  NETWORK_ERROR: "تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت ثم حاول مرّة أخرى.",
  UNKNOWN: "حدث خطأ غير متوقّع. يُرجى المحاولة مرّة أخرى.",
};

export function authMessageFor(code?: string | null): string {
  if (!code) return MESSAGES.UNKNOWN;
  return MESSAGES[code as AuthErrorCode] ?? MESSAGES.UNKNOWN;
}

const TERMINAL: ReadonlySet<string> = new Set<AuthErrorCode>([
  "TOKEN_MISSING",
  "TOKEN_INVALID",
  "SESSION_REVOKED",
  "SESSION_EXPIRED",
  "REFRESH_INVALID",
  "REFRESH_REUSE_DETECTED",
  "ACCOUNT_BLOCKED",
  "ADMIN_SESSION_REQUIRED",
]);

export const isTerminalAuthError = (code?: string | null) =>
  Boolean(code && TERMINAL.has(code));

export function encodeLoginCode(code: AuthErrorCode, retryAfterSec?: number) {
  return retryAfterSec ? `${code}:${retryAfterSec}` : code;
}

export function decodeLoginCode(raw?: string | null): {
  code: AuthErrorCode;
  retryAfterSec?: number;
} {
  if (!raw) return { code: "UNKNOWN" };
  const [code, seconds] = raw.split(":");
  const parsed = Number(seconds);
  return {
    code: (code as AuthErrorCode) || "UNKNOWN",
    retryAfterSec: Number.isFinite(parsed) && parsed > 0 ? parsed : undefined,
  };
}
