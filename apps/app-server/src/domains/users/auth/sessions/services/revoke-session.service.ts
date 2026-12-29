import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RedisService } from 'src/infra/redis/redis.service';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { sessionCacheKey } from './session-cache-key';
import { SessionRevokeReason, SessionSubject } from '@academyos/enums';

@Injectable()
export class RevokeSessionService {
  private readonly logger = new Logger(RevokeSessionService.name);

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    private readonly redis: RedisService,
  ) {}

  async execute(
    sessionId: string,
    reason: SessionRevokeReason,
    subject?: { _id: string; type: SessionSubject },
  ): Promise<boolean> {
    if (!Types.ObjectId.isValid(sessionId)) return false;

    const filter: Record<string, unknown> = {
      _id: new Types.ObjectId(sessionId),
      revokedAt: null,
    };

    if (subject) {
      filter.subject = new Types.ObjectId(subject._id);
      filter.subjectType = subject.type;
    }

    const result = await this.sessionModel.updateOne(filter, {
      $set: { revokedAt: new Date(), revokedReason: reason },
    });

    await this.redis.del(sessionCacheKey(sessionId));

    if (result.modifiedCount > 0) {
      this.logger.log(`session revoked · sid=${sessionId} reason=${reason}`);
      return true;
    }
    return false;
  }
}
