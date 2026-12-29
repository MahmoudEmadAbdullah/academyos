import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CLIENT_TOKEN_POLICY, IMPERSONATION_TTL_SEC, SESSION_AUDIT_RETENTION_DAYS, STUDENT_MAX_ACTIVE_SESSIONS } from 'src/shared/constants';
import { signAccessToken } from 'src/shared/utils/access-token.util';
import {
  generateRefreshToken,
  hashRefreshToken,
} from 'src/shared/utils/refresh-token.util';
import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { ClientContextDto } from '../dto/client-context.dto';
import { IssuedTokens } from '../dto/session.types';
import { RedisService } from 'src/infra/redis/redis.service';
import { sessionCacheKey } from './session-cache-key';
import {
  ClientType,
  RefreshTransport,
  SessionRevokeReason,
  SessionSubject,
  UserRole,
} from '@academyos/enums';

export interface CreateSessionInput {
  subjectType: SessionSubject;
  subject: string | Types.ObjectId;
  role: UserRole;
  phone?: string | null;
  email?: string | null;
  client: ClientType;
  context: ClientContextDto;
  fingerprint?: RequestFingerprint;
  platformAccount?: string | null;
  impersonation?: { admin: string; platform: string } | null;
}

export interface CreatedSession {
  session: AuthSessionDocument;
  tokens: IssuedTokens;
}

@Injectable()
export class CreateSessionService {
  private readonly logger = new Logger(CreateSessionService.name);

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    private readonly redis: RedisService,
  ) {}

  async execute(input: CreateSessionInput): Promise<CreatedSession> {
    const {
      subjectType, subject, role, phone, email, client, context, fingerprint,
    } = input;

    const platformAccount = input.platformAccount
      ? new Types.ObjectId(input.platformAccount)
      : null;

    const subjectId = new Types.ObjectId(String(subject));
    const policy = CLIENT_TOKEN_POLICY[client];
    const now = new Date();

    const refreshTransport =
      context.useCookies === undefined
        ? policy.refreshTransport
        : context.useCookies
          ? RefreshTransport.COOKIE
          : RefreshTransport.BODY;

    const absoluteTtlSec = input.impersonation ? Math.min(policy.absoluteTtlSec, IMPERSONATION_TTL_SEC) : policy.absoluteTtlSec;
    const absoluteExpiresAt = new Date(now.getTime() + absoluteTtlSec * 1000);
    const idleExpiresAt = new Date(
      Math.min(now.getTime() + policy.idleTtlSec * 1000, absoluteExpiresAt.getTime()),
    );

    if (context.deviceId) {
      const filter = { subject: subjectId, subjectType, platformAccount, deviceId: context.deviceId, revokedAt: null };
      const replaced = await this.sessionModel.find(filter).select('_id').lean();
      if (replaced.length) {
        await this.sessionModel.updateMany(
          { _id: { $in: replaced.map((row) => row._id) }, revokedAt: null },
          { $set: { revokedAt: now, revokedReason: SessionRevokeReason.DEVICE_REPLACED } },
        );
        await Promise.all(replaced.map((row) => this.redis.del(sessionCacheKey(String(row._id)))));
      }
    }

    if (subjectType === SessionSubject.ACCOUNT && platformAccount) {
      await this.enforceDeviceLimit(subjectId, platformAccount, now);
    }

    const sessionId = new Types.ObjectId();
    const refresh = generateRefreshToken(String(sessionId));

    const session = await this.sessionModel.create({
      _id: sessionId,
      subjectType,
      subject: subjectId,
      platformAccount,
      impersonator: input.impersonation ? new Types.ObjectId(input.impersonation.admin) : null,
      impersonatedPlatform: input.impersonation ? new Types.ObjectId(input.impersonation.platform) : null,
      client,
      deviceId: context.deviceId ?? null,
      deviceName: context.deviceName ?? null,
      platform: context.platform ?? null,
      appVersion: context.appVersion ?? null,
      refreshTransport,
      ip: fingerprint?.ip ?? null,
      userAgent: fingerprint?.userAgent ?? null,
      refreshTokenHash: hashRefreshToken(refresh.secret),
      previousTokenHash: null,
      rotatedAt: null,
      generation: 0,
      lastUsedAt: now,
      lastAuthAt: now,
      idleExpiresAt,
      absoluteExpiresAt,
      purgeAt: new Date(
        absoluteExpiresAt.getTime() + SESSION_AUDIT_RETENTION_DAYS * 86_400_000,
      ),
    });

    const accessToken = signAccessToken({
      _id: String(subjectId),
      type: subjectType,
      sid: String(sessionId),
      role,
      phone,
      email,
      pa: platformAccount ? String(platformAccount) : null,
      ttlSec: policy.accessTtlSec,
    });

    this.logger.log(`session created · subject=${subjectId} client=${client} sid=${sessionId}`);

    return {
      session,
      tokens: {
        accessToken,
        tokenType: 'Bearer',
        expiresIn: policy.accessTtlSec,
        refreshToken: refresh.raw,
        refreshExpiresAt: idleExpiresAt,
        refreshTransport,
      },
    };
  }

  private async enforceDeviceLimit(subject: Types.ObjectId, platformAccount: Types.ObjectId, now: Date): Promise<void> {
    const active = await this.sessionModel
      .find({
        subject,
        subjectType: SessionSubject.ACCOUNT,
        platformAccount,
        revokedAt: null,
        idleExpiresAt: { $gt: now },
        absoluteExpiresAt: { $gt: now },
      })
      .sort({ lastUsedAt: 1 })
      .select('_id')
      .lean();

    const evict = active.slice(0, Math.max(0, active.length - (STUDENT_MAX_ACTIVE_SESSIONS - 1)));
    if (!evict.length) return;

    const ids = evict.map((row) => row._id);
    await this.sessionModel.updateMany(
      { _id: { $in: ids }, revokedAt: null },
      { $set: { revokedAt: now, revokedReason: SessionRevokeReason.DEVICE_LIMIT } },
    );
    await Promise.all(ids.map((id) => this.redis.del(sessionCacheKey(String(id)))));

    this.logger.log(`device limit · subject=${subject} evicted=${ids.length}`);
  }
}
