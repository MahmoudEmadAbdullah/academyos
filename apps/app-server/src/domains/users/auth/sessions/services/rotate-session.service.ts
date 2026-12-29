import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CLIENT_TOKEN_POLICY, REFRESH_ROTATION_GRACE_MS } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import {
  hashRefreshToken,
  parseRefreshToken,
  safeCompareHash,
  successorRefreshToken,
} from 'src/shared/utils/refresh-token.util';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { RedisService } from 'src/infra/redis/redis.service';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { sessionCacheKey } from './session-cache-key';
import { AuthErrorCode, SessionRevokeReason, SessionSubject } from '@academyos/enums';

export interface RotatedSession {
  session: AuthSessionDocument;
  accessTtlSec: number;
  refreshToken: string | null;
  refreshExpiresAt: Date | null;
}

@Injectable()
export class RotateSessionService {
  private readonly logger = new Logger(RotateSessionService.name);

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    private readonly redis: RedisService,
  ) {}

  async execute(
    rawToken: string,
    subjectType: SessionSubject,
    fingerprint?: RequestFingerprint,
    isRetry = false,
  ): Promise<RotatedSession> {
    const parsed = parseRefreshToken(rawToken);
    if (!parsed || !Types.ObjectId.isValid(parsed.sessionId)) {
      throw new AuthException(AuthErrorCode.REFRESH_INVALID);
    }

    const hash = hashRefreshToken(parsed.secret);
    const now = new Date();

    const session = await this.sessionModel.findById(parsed.sessionId);
    if (!session || session.subjectType !== subjectType) {
      throw new AuthException(AuthErrorCode.REFRESH_INVALID);
    }

    const matchesCurrent = safeCompareHash(hash, session.refreshTokenHash);
    const matchesPrevious = safeCompareHash(hash, session.previousTokenHash);

    if (!matchesCurrent && !matchesPrevious) {
      this.logger.warn(`refresh secret mismatch · sid=${session._id}`);
      throw new AuthException(AuthErrorCode.REFRESH_INVALID);
    }

    if (session.revokedAt) {
      throw new AuthException(
        session.revokedReason === SessionRevokeReason.REUSE_DETECTED
          ? AuthErrorCode.REFRESH_REUSE_DETECTED
          : AuthErrorCode.SESSION_REVOKED,
      );
    }

    if (session.absoluteExpiresAt <= now || session.idleExpiresAt <= now) {
      await this.revoke(session, SessionRevokeReason.EXPIRED);
      throw new AuthException(AuthErrorCode.SESSION_EXPIRED);
    }

    if (matchesPrevious && !matchesCurrent) {
      const withinGrace =
        !!session.rotatedAt &&
        now.getTime() - session.rotatedAt.getTime() <= REFRESH_ROTATION_GRACE_MS;

      if (withinGrace) {
        const successor = successorRefreshToken(String(session._id), parsed.secret);
        const isCurrent = safeCompareHash(hashRefreshToken(successor.secret), session.refreshTokenHash);
        return {
          session,
          accessTtlSec: this.accessTtlFor(session),
          refreshToken: isCurrent ? successor.raw : null,
          refreshExpiresAt: isCurrent ? session.idleExpiresAt : null,
        };
      }

      await this.revoke(session, SessionRevokeReason.REUSE_DETECTED);
      this.logger.warn(`refresh reuse detected · sid=${session._id}`);
      throw new AuthException(AuthErrorCode.REFRESH_REUSE_DETECTED);
    }

    const next = successorRefreshToken(String(session._id), parsed.secret);
    const policy = CLIENT_TOKEN_POLICY[session.client];

    const idleExpiresAt = new Date(
      Math.min(now.getTime() + policy.idleTtlSec * 1000, session.absoluteExpiresAt.getTime()),
    );

    const updated = await this.sessionModel.findOneAndUpdate(
      { _id: session._id, refreshTokenHash: hash, revokedAt: null },
      {
        $set: {
          refreshTokenHash: hashRefreshToken(next.secret),
          previousTokenHash: hash,
          rotatedAt: now,
          lastUsedAt: now,
          idleExpiresAt,
          ip: fingerprint?.ip ?? session.ip,
          userAgent: fingerprint?.userAgent ?? session.userAgent,
        },
        $inc: { generation: 1 },
      },
      { new: true },
    );

    if (!updated) {
      if (isRetry) throw new AuthException(AuthErrorCode.REFRESH_INVALID);
      return this.execute(rawToken, subjectType, fingerprint, true);
    }

    await this.redis.del(sessionCacheKey(String(updated._id)));

    return {
      session: updated,
      accessTtlSec: this.accessTtlFor(updated),
      refreshToken: next.raw,
      refreshExpiresAt: idleExpiresAt,
    };
  }

  private accessTtlFor(session: AuthSessionDocument): number {
    return CLIENT_TOKEN_POLICY[session.client].accessTtlSec;
  }

  private async revoke(session: AuthSessionDocument, reason: SessionRevokeReason) {
    await this.sessionModel.updateOne(
      { _id: session._id, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    );
    await this.redis.del(sessionCacheKey(String(session._id)));
  }
}
