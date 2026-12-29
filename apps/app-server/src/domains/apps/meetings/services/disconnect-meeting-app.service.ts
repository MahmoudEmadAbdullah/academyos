import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MeetingConnection, MeetingConnectionDocument } from '../schemas/meeting-connection.schema';
import { MeetingProvidersService } from './meeting-providers.service';
import { MeetingTokenService } from './meeting-token.service';
import { MeetingErrorCode, MeetingProvider } from '@academyos/enums';

@Injectable()
export class DisconnectMeetingAppService {
  private readonly logger = new Logger(DisconnectMeetingAppService.name);

  constructor(
    @InjectModel(MeetingConnection.name) private readonly model: Model<MeetingConnectionDocument>,
    private readonly providers: MeetingProvidersService,
    private readonly tokens: MeetingTokenService,
  ) {}

  async execute(platform: string, provider: MeetingProvider): Promise<void> {
    const connection = await this.model.findOne({ platform: new Types.ObjectId(platform), provider });
    if (!connection) throw new NotFoundException({ code: MeetingErrorCode.NOT_CONNECTED, message: 'هذا الحساب غير مرتبط بالمنصّة' });

    try {
      await this.providers.get(provider).revoke(this.tokens.refreshToken(connection));
    } catch (error) {
      this.logger.warn(`meeting revoke failed · ${provider} · ${platform} · ${(error as Error).message}`);
    }
    await this.model.deleteOne({ _id: connection._id });
  }

  async byExternalUser(provider: MeetingProvider, externalUserId: string): Promise<number> {
    if (!externalUserId) return 0;
    const result = await this.model.deleteMany({ provider, externalUserId });
    return result.deletedCount;
  }
}
