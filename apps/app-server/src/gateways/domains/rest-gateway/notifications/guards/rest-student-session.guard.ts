import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { AuthErrorCode, PlatformAccountStatus, SessionSubject } from '@academyos/enums';

export interface RestStudentSession {
  account: string;
  platformAccount: string;
  platform: string;
  sessionId: string;
  expiresAt: number;
}

export type RestStudentSessionRequest = Request & { studentSession?: RestStudentSession };

@Injectable()
export class RestStudentSessionGuard implements CanActivate {
  constructor(
    private readonly verifyAccessSession: VerifyAccessSessionService,
    private readonly resolvePlatformByHost: ResolvePlatformByHostService,
    private readonly findPlatformAccount: FindPlatformAccountService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RestStudentSessionRequest>();

    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) throw new AuthException(AuthErrorCode.TOKEN_MISSING);

    const result = verifyAccessToken(token);
    if (result.status === 'expired') throw new AuthException(AuthErrorCode.TOKEN_EXPIRED);
    if (result.status === 'invalid') throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const { payload } = result;
    if (payload.type !== SessionSubject.ACCOUNT || !payload.pa) throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const host = typeof req.query.host === 'string' ? req.query.host.trim() : '';
    if (!host) throw new ForbiddenException('الطلب غير موجَّه إلى أي منصّة');

    const [, platform] = await Promise.all([
      this.verifyAccessSession.execute({ sessionId: payload.sid, subject: payload._id, subjectType: payload.type }),
      this.resolvePlatformByHost.execute(host),
    ]);
    const platformAccount = await this.findPlatformAccount.byId(String(platform._id), payload.pa);
    if (!platformAccount) throw new ForbiddenException('ليس لديك حساب على هذه المنصّة');
    if (platformAccount.status !== PlatformAccountStatus.ACTIVE) throw new ForbiddenException('حسابك في هذه المنصّة موقوف');

    req.studentSession = {
      account: payload._id,
      platformAccount: String(platformAccount._id),
      platform: String(platform._id),
      sessionId: payload.sid,
      expiresAt: (payload.exp ?? 0) * 1000,
    };
    return true;
  }
}
