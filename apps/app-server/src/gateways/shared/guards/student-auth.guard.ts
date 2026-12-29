import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { ResolvePlatformByHostService } from 'src/domains/platforms/platform-resolver/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { DEVICE_HEADER, GEO_CITY_HEADER, GEO_COUNTRY_HEADER } from 'src/shared/constants';
import { RELAY_KEY_HEADER, isTrustedRelay } from 'src/shared/utils/client-ip.util';
import { RecordStudentAccessService } from 'src/domains/protection/sharing/services';
import { cleanHeaderValue } from 'src/domains/protection/sharing/utils/assess-sharing.util';
import { GatewayContext } from '../context/gateway-context';
import { AuthErrorCode, PlatformAccountStatus, SessionSubject } from '@academyos/enums';

@Injectable()
export class StudentAuthGuard implements CanActivate {
  constructor(
    private readonly verifyAccessSession: VerifyAccessSessionService,
    private readonly resolvePlatformByHost: ResolvePlatformByHostService,
    private readonly findPlatformAccount: FindPlatformAccountService,
    private readonly recordStudentAccess: RecordStudentAccessService,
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
    if (payload.type !== SessionSubject.ACCOUNT || !payload.pa) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    const host = this.readHost(gql.getArgs<Record<string, unknown>>());
    if (!host) throw new ForbiddenException('الطلب غير موجَّه إلى أي منصّة');

    const [session, platform] = await Promise.all([
      this.verifyAccessSession.execute({
        sessionId: payload.sid,
        subject: payload._id,
        subjectType: payload.type,
      }),
      this.resolvePlatformByHost.execute(host),
    ]);

    const platformAccount = await this.findPlatformAccount.byId(
      String(platform._id),
      payload.pa,
    );

    if (!platformAccount) throw new ForbiddenException('ليس لديك حساب على هذه المنصّة');

    if (platformAccount.status !== PlatformAccountStatus.ACTIVE) {
      throw new ForbiddenException('حسابك في هذه المنصّة موقوف');
    }

    ctx.student = {
      account: payload._id,
      platformAccount: String(platformAccount._id),
      platform: String(platform._id),
      sessionId: session._id,
    };

    const headers = ctx.req.headers;
    const relayed = isTrustedRelay(headers[RELAY_KEY_HEADER], process.env.ACADEMYOS_RELAY_KEY);
    this.recordStudentAccess.record({
      platform: String(platform._id),
      platformAccount: String(platformAccount._id),
      device: cleanHeaderValue(headers[DEVICE_HEADER], 64),
      city: relayed ? cleanHeaderValue(headers[GEO_CITY_HEADER], 64) : '',
      country: relayed ? cleanHeaderValue(headers[GEO_COUNTRY_HEADER], 2) || null : null,
    });

    return true;
  }

  private readHost(args: Record<string, unknown>): string | null {
    if (typeof args.host === 'string') return args.host;

    const input = args.input as Record<string, unknown> | undefined;
    return typeof input?.host === 'string' ? input.host : null;
  }
}
