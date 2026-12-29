import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { AuthErrorCode, SessionSubject } from '@academyos/enums';

export interface RestUserSession {
  userId: string;
  sessionId: string;
  expiresAt: number;
}

export type RestUserSessionRequest = Request & { userSession?: RestUserSession };

@Injectable()
export class RestUserSessionGuard implements CanActivate {
  constructor(private readonly verifyAccessSession: VerifyAccessSessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RestUserSessionRequest>();

    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) throw new AuthException(AuthErrorCode.TOKEN_MISSING);

    const result = verifyAccessToken(token);
    if (result.status === 'expired') throw new AuthException(AuthErrorCode.TOKEN_EXPIRED);
    if (result.status === 'invalid') throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const { payload } = result;
    if (payload.type !== SessionSubject.USER) throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    await this.verifyAccessSession.execute({ sessionId: payload.sid, subject: payload._id, subjectType: payload.type });

    req.userSession = { userId: payload._id, sessionId: payload.sid, expiresAt: (payload.exp ?? 0) * 1000 };
    return true;
  }
}
