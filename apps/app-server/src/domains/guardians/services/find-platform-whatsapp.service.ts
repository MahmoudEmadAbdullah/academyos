import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WhatsAppSender } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { open } from 'src/shared/utils/secret-box.util';
import { PlatformWhatsapp, PlatformWhatsappDocument } from '../schemas/platform-whatsapp.schema';
import { canSendFrom } from '../utils/whatsapp-connection.util';
import { GuardianMessageKind } from '@academyos/enums';

@Injectable()
export class FindPlatformWhatsappService {
  constructor(
    @InjectModel(PlatformWhatsapp.name) private readonly model: Model<PlatformWhatsappDocument>,
    private readonly config: ConfigService,
  ) {}

  byPlatform(platform: string | Types.ObjectId): Promise<PlatformWhatsappDocument | null> {
    return this.model.findOne({ platform: new Types.ObjectId(String(platform)) });
  }

  byPhoneNumberId(phoneNumberId: string): Promise<PlatformWhatsappDocument | null> {
    return this.model.findOne({ phoneNumberId });
  }

  token(connection: PlatformWhatsappDocument): string {
    return open(connection.token, this.config.get<string>('paymentCredentialsKey') ?? '');
  }

  async sender(platform: Types.ObjectId, kind: GuardianMessageKind, language: string): Promise<WhatsAppSender | null> {
    const connection = await this.byPlatform(platform);
    if (!connection || !canSendFrom(connection, kind, language)) return null;
    return { phoneNumberId: connection.phoneNumberId, token: this.token(connection) };
  }
}
