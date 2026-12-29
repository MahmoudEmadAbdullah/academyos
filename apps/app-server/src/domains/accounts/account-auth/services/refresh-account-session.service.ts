import { Injectable } from '@nestjs/common';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { signAccessToken } from 'src/shared/utils/access-token.util';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import {
  RotateSessionService,
  RevokeAllSessionsService,
} from 'src/domains/users/auth/sessions/services';
import { IssuedTokens } from 'src/domains/users/auth/sessions/dto/session.types';
import { FindAccountByIdService } from '../../accounts/services';
import { FindPlatformAccountService } from '../../platform-accounts/services';
import {
  AuthErrorCode,
  PlatformAccountStatus,
  SessionRevokeReason,
  SessionSubject,
  UserRole,
} from '@academyos/enums';

@Injectable()
export class RefreshAccountSessionService {
  constructor(
    private readonly rotateSessionService: RotateSessionService,
    private readonly revokeAllSessionsService: RevokeAllSessionsService,
    private readonly findAccountByIdService: FindAccountByIdService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
  ) {}

  async guardian(refreshToken: string, fingerprint?: RequestFingerprint): Promise<{ tokens: IssuedTokens }> {
    const rotated = await this.rotateSessionService.execute(refreshToken, SessionSubject.ACCOUNT, fingerprint);
    if (rotated.session.platformAccount) throw new AuthException(AuthErrorCode.SESSION_REVOKED);
    const subject = String(rotated.session.subject);
    const account = await this.findAccountByIdService.execute(subject).catch(() => null);
    if (!account || account.blocked) {
      await this.revokeAllSessionsService.execute({
        subject,
        subjectType: SessionSubject.ACCOUNT,
        reason: account ? SessionRevokeReason.ACCOUNT_BLOCKED : SessionRevokeReason.ACCOUNT_DELETED,
      });
      throw new AuthException(AuthErrorCode.SESSION_REVOKED);
    }
    const accessToken = signAccessToken({
      _id: subject,
      type: SessionSubject.ACCOUNT,
      sid: String(rotated.session._id),
      role: UserRole.USER,
      email: account.email,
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

  async execute(
    refreshToken: string,
    fingerprint?: RequestFingerprint,
  ): Promise<{ tokens: IssuedTokens }> {
    const rotated = await this.rotateSessionService.execute(
      refreshToken,
      SessionSubject.ACCOUNT,
      fingerprint,
    );

    const subject = String(rotated.session.subject);
    const platformAccountId = rotated.session.platformAccount
      ? String(rotated.session.platformAccount)
      : null;

    if (!platformAccountId) throw new AuthException(AuthErrorCode.SESSION_REVOKED);

    const account = await this.findAccountByIdService.execute(subject).catch(() => null);

    if (!account || account.blocked) {
      await this.revokeAllSessionsService.execute({
        subject,
        subjectType: SessionSubject.ACCOUNT,
        reason: account ? SessionRevokeReason.ACCOUNT_BLOCKED : SessionRevokeReason.ACCOUNT_DELETED,
      });
      throw new AuthException(AuthErrorCode.SESSION_REVOKED);
    }

    const platformAccount = await this.findPlatformAccountService.byIdForAccount(
      platformAccountId,
      subject,
    );

    if (!platformAccount) throw new AuthException(AuthErrorCode.SESSION_REVOKED);

    if (platformAccount.status !== PlatformAccountStatus.ACTIVE) {
      throw new AuthException(AuthErrorCode.SESSION_REVOKED, 'حسابك في هذه المنصّة موقوف');
    }

    const accessToken = signAccessToken({
      _id: subject,
      type: SessionSubject.ACCOUNT,
      sid: String(rotated.session._id),
      role: UserRole.USER,
      email: account.email,
      pa: platformAccountId,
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
