import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SESSION_CACHE_TTL_SEC, SESSION_TOUCH_INTERVAL_MS } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { RedisService } from 'src/infra/redis/redis.service';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { sessionCacheKey } from './session-cache-key';
import { AuthErrorCode, ClientType, SessionRevokeReason, SessionSubject } from '@academyos/enums';

export interface VerifiedSession {
  _id: string;
  client: ClientType;
  impersonator: string | null;
  impersonatedPlatform: string | null;
}

interface CachedSession extends VerifiedSession {
  subject: string;
  subjectType: SessionSubject;
  idleExpiresAt: string;
  absoluteExpiresAt: string;
}

@Injectable()
export class VerifyAccessSessionService {
  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    private readonly redis: RedisService,
  ) {}

  async execute(input: {
    sessionId?: string;
    subject: string;
    subjectType: SessionSubject;
  }): Promise<VerifiedSession> {
    const { sessionId, subject, subjectType } = input;

    if (!sessionId || !Types.ObjectId.isValid(sessionId)) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    const cached = await this.redis.get(sessionCacheKey(sessionId));
    if (cached) {
      const hit = JSON.parse(cached) as CachedSession;
      const now = new Date();
      const stillValid =
        hit.subject === subject &&
        hit.subjectType === subjectType &&
        new Date(hit.idleExpiresAt) > now &&
        new Date(hit.absoluteExpiresAt) > now;

      if (stillValid) {
        return { _id: hit._id, client: hit.client, impersonator: hit.impersonator ?? null, impersonatedPlatform: hit.impersonatedPlatform ?? null };
      }
      await this.redis.del(sessionCacheKey(sessionId));
    }

    const session = await this.sessionModel
      .findById(sessionId)
      .select('subject subjectType client revokedAt idleExpiresAt absoluteExpiresAt lastUsedAt impersonator impersonatedPlatform');

    if (!session) throw new AuthException(AuthErrorCode.SESSION_REVOKED);

    if (String(session.subject) !== subject || session.subjectType !== subjectType) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    if (session.revokedAt) throw new AuthException(AuthErrorCode.SESSION_REVOKED);

    const now = new Date();
    if (session.absoluteExpiresAt <= now || session.idleExpiresAt <= now) {
      await this.sessionModel.updateOne(
        { _id: session._id, revokedAt: null },
        { $set: { revokedAt: now, revokedReason: SessionRevokeReason.EXPIRED } },
      );
      throw new AuthException(AuthErrorCode.SESSION_EXPIRED);
    }

    if (now.getTime() - session.lastUsedAt.getTime() > SESSION_TOUCH_INTERVAL_MS) {
      void this.sessionModel
        .updateOne({ _id: session._id }, { $set: { lastUsedAt: now } })
        .catch(() => undefined);
    }

    const verified: VerifiedSession = {
      _id: String(session._id),
      client: session.client,
      impersonator: session.impersonator ? String(session.impersonator) : null,
      impersonatedPlatform: session.impersonatedPlatform ? String(session.impersonatedPlatform) : null,
    };

    const ttlSec = Math.min(
      SESSION_CACHE_TTL_SEC,
      Math.floor((session.idleExpiresAt.getTime() - now.getTime()) / 1000),
    );

    await this.redis.set(
      sessionCacheKey(verified._id),
      JSON.stringify({
        ...verified,
        subject: String(session.subject),
        subjectType: session.subjectType,
        idleExpiresAt: session.idleExpiresAt.toISOString(),
        absoluteExpiresAt: session.absoluteExpiresAt.toISOString(),
      } satisfies CachedSession),
      ttlSec,
    );

    return verified;
  }
}
