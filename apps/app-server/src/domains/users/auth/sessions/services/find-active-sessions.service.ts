import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuthSession, AuthSessionDocument } from '../schemas/auth-session.schema';
import { ClientType, SessionSubject } from '@academyos/enums';

export interface ActiveSession {
  _id: string;
  client: ClientType;
  deviceId?: string | null;
  deviceName?: string | null;
  platform?: string | null;
  appVersion?: string | null;
  ip?: string | null;
  lastUsedAt: Date;
  createdAt?: Date;
  absoluteExpiresAt: Date;
  current: boolean;
}

@Injectable()
export class FindActiveSessionsService {
  constructor(
    @InjectModel(AuthSession.name)
    private readonly sessionModel: Model<AuthSessionDocument>,
  ) {}

  async execute(input: {
    subject: string;
    subjectType: SessionSubject;
    currentSessionId?: string;
  }): Promise<ActiveSession[]> {
    const now = new Date();

    const sessions = await this.sessionModel
      .find({
        subject: new Types.ObjectId(input.subject),
        subjectType: input.subjectType,
        revokedAt: null,
        idleExpiresAt: { $gt: now },
        absoluteExpiresAt: { $gt: now },
      })
      .select('client deviceId deviceName platform appVersion ip lastUsedAt createdAt absoluteExpiresAt')
      .sort({ lastUsedAt: -1 })
      .lean();

    return sessions.map((session) => ({
      _id: String(session._id),
      client: session.client,
      deviceId: session.deviceId,
      deviceName: session.deviceName,
      platform: session.platform,
      appVersion: session.appVersion,
      ip: session.ip,
      lastUsedAt: session.lastUsedAt,
      createdAt: session.createdAt,
      absoluteExpiresAt: session.absoluteExpiresAt,
      current: String(session._id) === input.currentSessionId,
    }));
  }
}
