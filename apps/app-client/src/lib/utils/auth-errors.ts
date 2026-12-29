import type { AuthErrorCode } from "@/lib/types/auth";

const MESSAGES: Record<AuthErrorCode, string> = {
  TOKEN_MISSING: "الجلسة غير موجودة. سجّل الدخول من جديد.",
  TOKEN_EXPIRED: "انتهت صلاحية الجلسة. سجّل الدخول من جديد.",
  TOKEN_INVALID: "الجلسة غير صالحة. سجّل الدخول من جديد.",
  SESSION_REVOKED: "تم إنهاء الجلسة من جهاز آخر. سجّل الدخول من جديد.",
  SESSION_EXPIRED: "انتهت مدّة الجلسة. سجّل الدخول من جديد.",
  REFRESH_INVALID: "تعذّر تجديد الجلسة. سجّل الدخول من جديد.",
  REFRESH_REUSE_DETECTED:
    "تم إنهاء جلستك لأسباب أمنية. يُرجى تسجيل الدخول من جديد.",
  ACCOUNT_BLOCKED: "حسابك موقوف. يُرجى التواصل مع الدعم.",
  INVALID_CREDENTIALS: "بيانات الدخول غير صحيحة.",
  OTP_INVALID: "رمز التحقق غير صحيح.",
  OTP_EXPIRED: "انتهت صلاحية الرمز. اطلب رمزًا جديدًا.",
  OTP_TOO_MANY_ATTEMPTS: "محاولات كثيرة. يُرجى الانتظار قليلًا ثم المحاولة مرّة أخرى.",
  OTP_NOT_VERIFIED: "يُرجى التحقّق من الرمز أولًا.",
  IDENTIFIER_ALREADY_USED: "هذا الحساب مسجّل بالفعل. يمكنك تسجيل الدخول.",
  IDENTIFIER_INVALID: "البيانات المدخلة غير صالحة.",
  STAFF_ACCOUNT_EXISTS: "لديك حساب بهذا الرقم بالفعل. يُرجى تسجيل الدخول بكلمة المرور ثم إدخال الكود.",
  INVITATION_NOT_FOUND: "كود التفعيل أو رقم الهاتف غير صحيح، أو انتهت صلاحية الكود.",
  TEAM_CODE_LOCKED: "تجاوزت عدد المحاولات المسموح به. يُرجى المحاولة بعد ساعة.",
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
