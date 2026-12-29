import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { IMPERSONATION_BLOCKED_OPERATIONS } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { verifyAccessToken } from 'src/shared/utils/access-token.util';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { GatewayContext } from '../context/gateway-context';
import { requestMemo } from '../context/request-memo';
import { AuthErrorCode, ImpersonationErrorCode, SessionSubject } from '@academyos/enums';

@Injectable()
export class GqlAuthGuard implements CanActivate {
  constructor(private readonly verifyAccessSession: VerifyAccessSessionService) {}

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
    if (payload.type !== SessionSubject.USER) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    const session = await requestMemo(ctx.req, `session:${payload.sid}:${payload._id}`, () =>
      this.verifyAccessSession.execute({
        sessionId: payload.sid,
        subject: payload._id,
        subjectType: payload.type,
      }),
    );

    ctx.user = {
      _id: payload._id,
      role: payload.role,
      sessionId: session._id,
      client: session.client,
      impersonator: session.impersonator,
      impersonatedPlatform: session.impersonatedPlatform,
    };

    if (session.impersonator) {
      const info = gql.getInfo<{ fieldName?: string; parentType?: { name?: string } } | undefined>();
      if (info?.parentType?.name === 'Mutation' && info.fieldName && IMPERSONATION_BLOCKED_OPERATIONS.has(info.fieldName)) {
        throw new ForbiddenException({
          code: ImpersonationErrorCode.BLOCKED,
          message: 'هذه العملية غير متاحة في جلسة الدعم — يُجريها مالك المنصّة بنفسه.',
        });
      }
    }

    return true;
  }
}
