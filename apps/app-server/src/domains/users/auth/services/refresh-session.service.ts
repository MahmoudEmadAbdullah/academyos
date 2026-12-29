import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { signAccessToken } from 'src/shared/utils/access-token.util';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { FindUserByIdService } from '../../users/services';
import { RotateSessionService, RevokeAllSessionsService } from '../sessions/services';
import { IssuedTokens } from '../sessions/dto/session.types';
import { AuthErrorCode, SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class RefreshSessionService {
  constructor(
    private readonly rotateSessionService: RotateSessionService,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
    private readonly findUserByIdService: FindUserByIdService,
  ) {}

  async execute(refreshToken: string, fingerprint?: RequestFingerprint): Promise<{ tokens: IssuedTokens }> {
    const rotated = await this.rotateSessionService.execute(
      refreshToken,
      SessionSubject.USER,
      fingerprint,
    );

    const subject = String(rotated.session.subject);
    const user = await this.findUserByIdService.execute(subject);

    if (!user) {
      await this.revokeAllSessionsService.execute({
        subject,
        subjectType: SessionSubject.USER,
        reason: SessionRevokeReason.ACCOUNT_DELETED,
      });
      throw new AuthException(AuthErrorCode.SESSION_REVOKED);
    }

    if (user.blocked) {
      await this.revokeAllSessionsService.execute({
        subject,
        subjectType: SessionSubject.USER,
        reason: SessionRevokeReason.ACCOUNT_BLOCKED,
      });
      throw AuthException.forbidden(AuthErrorCode.ACCOUNT_BLOCKED, user.blockedReason);
    }

    const accessToken = signAccessToken({
      _id: subject,
      type: SessionSubject.USER,
      sid: String(rotated.session._id),
      role: user.role,
      phone: user.phone,
      email: user.email,
      ttlSec: rotated.accessTtlSec,
    });

    return {
      tokens: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: rotated.accessTtlSec,
        refreshToken: rotated.refreshToken,
        refreshExpiresAt: rotated.refreshExpiresAt,
        refreshTransport: rotated.session.refreshTransport,
      },
    };
  }
}
