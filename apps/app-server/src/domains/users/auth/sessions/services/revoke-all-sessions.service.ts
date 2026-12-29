import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RedisService } from 'src/infra/redis/redis.service';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { sessionCacheKey } from './session-cache-key';
import { SessionRevokeReason, SessionSubject } from '@academyos/enums';

export interface RevokeAllSessionsInput {
  subject: string | Types.ObjectId;
  subjectType: SessionSubject;
  reason: SessionRevokeReason;
  exceptSessionId?: string | null;
}

@Injectable()
export class RevokeAllSessionsService {
  private readonly logger = new Logger(RevokeAllSessionsService.name);

  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
    private readonly redis: RedisService,
  ) {}

  async execute({ subject, subjectType, reason, exceptSessionId }: RevokeAllSessionsInput): Promise<number> {
    const filter: Record<string, unknown> = {
      subject: new Types.ObjectId(String(subject)),
      subjectType,
      revokedAt: null,
    };

    if (exceptSessionId && Types.ObjectId.isValid(exceptSessionId)) {
      filter._id = { $ne: new Types.ObjectId(exceptSessionId) };
    }

    const targets = await this.sessionModel.find(filter).select('_id').lean();

    const result = await this.sessionModel.updateMany(filter, {
      $set: { revokedAt: new Date(), revokedReason: reason },
    });

    await this.redis.del(...targets.map((s) => sessionCacheKey(String(s._id))));

    if (result.modifiedCount > 0) {
      this.logger.log(`${result.modifiedCount} session(s) revoked · subject=${subject} reason=${reason}`);
    }

    return result.modifiedCount;
  }
}
