import { Injectable } from '@nestjs/common';
import { randomBytes, timingSafeEqual } from 'crypto';
import { Request, Response } from 'express';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { AuthErrorCode } from '@academyos/enums';

export const REFRESH_COOKIE = 'academyos_rt';
export const CSRF_COOKIE = 'academyos_csrf';
export const CSRF_HEADER = 'x-csrf-token';

@Injectable()
export class RefreshCookieService {
  private isSecure(): boolean {
    return process.env.NODE_ENV === 'production';
  }

  issue(response: Response, refreshToken: string, expiresAt: Date | null): string {
    const csrfToken = randomBytes(32).toString('base64url');
    const expires = expiresAt ?? undefined;

    response.cookie(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: this.isSecure(),
      sameSite: 'strict',
      path: '/',
      expires,
    });

    response.cookie(CSRF_COOKIE, csrfToken, {
      httpOnly: false,
      secure: this.isSecure(),
      sameSite: 'strict',
      path: '/',
      expires,
    });

    return csrfToken;
  }

  clear(response: Response): void {
    response.clearCookie(REFRESH_COOKIE, { path: '/' });
    response.clearCookie(CSRF_COOKIE, { path: '/' });
  }

  resolve(request: Request, fromBody?: string | null): string {
    if (fromBody) return fromBody;

    const cookies = (request as Request & { cookies?: Record<string, string> }).cookies;
    const fromCookie = cookies?.[REFRESH_COOKIE];

    if (!fromCookie) {
      throw new AuthException(AuthErrorCode.REFRESH_INVALID, 'توكين التجديد مطلوب');
    }

    const expected = cookies?.[CSRF_COOKIE];
    const provided = request.headers[CSRF_HEADER];
    const providedValue = Array.isArray(provided) ? provided[0] : provided;

    if (!expected || !providedValue || !this.safeEqual(expected, providedValue)) {
      throw new AuthException(
        AuthErrorCode.REFRESH_INVALID,
        'طلب غير موثوق — رمز الحماية مفقود أو غير مطابق',
      );
    }

    return fromCookie;
  }

  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return timingSafeEqual(bufA, bufB);
  }
}
