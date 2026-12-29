import { HttpException, HttpStatus } from '@nestjs/common';
import { AuthErrorCode } from '@academyos/enums';

export class AuthException extends HttpException {
  constructor(
    public readonly code: AuthErrorCode,
    message?: string,
    status: HttpStatus = HttpStatus.UNAUTHORIZED,
  ) {
    super({ code, message: message ?? AUTH_ERROR_MESSAGES[code] }, status);
  }

  static forbidden(code: AuthErrorCode, message?: string) {
    return new AuthException(code, message, HttpStatus.FORBIDDEN);
  }

  static badRequest(code: AuthErrorCode, message?: string) {
    return new AuthException(code, message, HttpStatus.BAD_REQUEST);
  }

  static conflict(code: AuthErrorCode, message?: string) {
    return new AuthException(code, message, HttpStatus.CONFLICT);
  }
}

const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  [AuthErrorCode.TOKEN_MISSING]: 'التوكين مفقود',
  [AuthErrorCode.TOKEN_EXPIRED]: 'انتهت صلاحية التوكين',
  [AuthErrorCode.TOKEN_INVALID]: 'التوكين غير صالح',
  [AuthErrorCode.SESSION_REVOKED]: 'تم إنهاء هذه الجلسة — سجّل الدخول من جديد',
  [AuthErrorCode.SESSION_EXPIRED]: 'انتهت صلاحية الجلسة — سجّل الدخول من جديد',
  [AuthErrorCode.REFRESH_INVALID]: 'توكين التجديد غير صالح',
  [AuthErrorCode.REFRESH_REUSE_DETECTED]:
    'تم إنهاء جلستك لأسباب أمنية. من فضلك سجّل الدخول من جديد',
  [AuthErrorCode.ACCOUNT_BLOCKED]: 'حسابك محظور — تواصل مع الدعم',
  [AuthErrorCode.INVALID_CREDENTIALS]: 'بيانات الدخول غير صحيحة',
  [AuthErrorCode.OTP_INVALID]: 'رمز التحقق غير صحيح',
  [AuthErrorCode.OTP_EXPIRED]: 'انتهت صلاحية رمز التحقق — اطلب رمزًا جديدًا',
  [AuthErrorCode.OTP_TOO_MANY_ATTEMPTS]:
    'محاولات كثيرة في وقت قصير. يُرجى الانتظار قليلًا ثم المحاولة مرّة أخرى.',
  [AuthErrorCode.OTP_NOT_VERIFIED]: 'لم يتم التحقق من رمز OTP بعد',
  [AuthErrorCode.IDENTIFIER_ALREADY_USED]: 'هذا الحساب مستخدم بالفعل',
  [AuthErrorCode.IDENTIFIER_INVALID]: 'المعرّف غير صالح',
};
