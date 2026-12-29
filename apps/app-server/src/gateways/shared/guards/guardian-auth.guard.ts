import { centerFeatureOn } from 'src/shared/utils/center-features.util';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { GatewayContext } from '../context/gateway-context';
import { AuthErrorCode, CenterFeature, SessionSubject } from '@academyos/enums';

@Injectable()
export class GuardianAuthGuard implements CanActivate {
  constructor(
    private readonly verifyAccessSession: VerifyAccessSessionService,
    private readonly resolvePlatformByHost: ResolvePlatformByHostService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const gql = GqlExecutionContext.create(context);
    const ctx = gql.getContext<GatewayContext>();
    const header = ctx.req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : null;
    if (!token) throw new AuthException(AuthErrorCode.TOKEN_MISSING);

    const result = verifyAccessToken(token);
    if (result.status === 'expired') throw new AuthException(AuthErrorCode.TOKEN_EXPIRED);
    if (result.status === 'invalid') throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    const { payload } = result;
    if (payload.type !== SessionSubject.ACCOUNT || payload.pa || !payload.email) throw new AuthException(AuthErrorCode.TOKEN_INVALID);

    const args = gql.getArgs<Record<string, unknown>>();
    const host = typeof args.host === 'string' ? args.host : typeof (args.input as Record<string, unknown> | undefined)?.host === 'string' ? String((args.input as Record<string, unknown>).host) : null;
    if (!host) throw new ForbiddenException('الطلب غير موجَّه إلى أي منصّة');

    const [, platform] = await Promise.all([
      this.verifyAccessSession.execute({ sessionId: payload.sid, subject: payload._id, subjectType: payload.type }),
      this.resolvePlatformByHost.execute(host),
    ]);
    if (!centerFeatureOn(platform, CenterFeature.GUARDIANS)) throw guardiansDisabled();
    ctx.guardian = { account: payload._id, email: String(payload.email), platform: String(platform._id) };
    return true;
  }
}

export const guardiansDisabled = () =>
  new ForbiddenException({ code: 'GUARDIANS_DISABLED', message: 'خدمة أولياء الأمور غير متاحة في هذه المنصّة' });
