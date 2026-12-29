import {
  BadRequestException,
  ForbiddenException,
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import {
  HasPlatformActionService,
  ResolvedPlatformAccess,
} from 'src/domains/platforms/platform-permissions/services';
import { FindPlatformBySubdomainService } from 'src/domains/platforms/platforms/services';
import { PLATFORM_HEADER } from 'src/gateways/shared/context/gateway-context';
import { AuthErrorCode, ImpersonationErrorCode, SessionSubject } from '@academyos/enums';

export interface RestPlatformMember {
  userId: string;
  platformId: string;
  access: ResolvedPlatformAccess;
}

export type RestMemberRequest = Request & { member?: RestPlatformMember };

@Injectable()
export class RestPlatformMemberGuard implements CanActivate {
  constructor(
    private readonly verifyAccessSession: VerifyAccessSessionService,
    private readonly findPlatformBySubdomainService: FindPlatformBySubdomainService,
    private readonly hasPlatformActionService: HasPlatformActionService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RestMemberRequest>();

    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) throw new AuthException(AuthErrorCode.TOKEN_MISSING);

    const result = verifyAccessToken(token);
    if (result.status === 'expired')
      throw new AuthException(AuthErrorCode.TOKEN_EXPIRED);
    if (result.status === 'invalid')
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const { payload } = result;
    if (payload.type !== SessionSubject.USER)
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const session = await this.verifyAccessSession.execute({
      sessionId: payload.sid,
      subject: payload._id,
      subjectType: payload.type,
    });

    if (session.impersonator) {
      throw new ForbiddenException({
        code: ImpersonationErrorCode.BLOCKED,
        message: 'المساعد غير متاح في جلسة الدعم.',
      });
    }

    const raw = req.headers[PLATFORM_HEADER];
    const subdomain = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
    if (!subdomain)
      throw new BadRequestException(
        `هيدر ${PLATFORM_HEADER} مطلوب (subdomain المنصة)`,
      );

    const platform =
      await this.findPlatformBySubdomainService.execute(subdomain);
    if (!platform) throw new NotFoundException('المنصة غير موجودة');

    const access = await this.hasPlatformActionService.execute(
      payload._id,
      String(platform._id),
      [],
    );
    if (access.scope) {
      throw new ForbiddenException({
        code: 'STAFF_SCOPE',
        message: 'أطلس متاح لإدارة المنصّة فقط حاليًا.',
      });
    }

    req.member = {
      userId: payload._id,
      platformId: String(platform._id),
      access,
    };
    return true;
  }
}
