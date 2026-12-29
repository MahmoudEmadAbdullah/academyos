import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { PlatformWhatsapp, PlatformWhatsappDocument } from '../schemas/platform-whatsapp.schema';
import { FindPlatformWhatsappService } from './find-platform-whatsapp.service';
import { WhatsappErrorCode } from '@academyos/enums';

@Injectable()
export class DisconnectWhatsappService {
  private readonly logger = new Logger(DisconnectWhatsappService.name);

  constructor(
    @InjectModel(PlatformWhatsapp.name) private readonly model: Model<PlatformWhatsappDocument>,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
  ) {}

  async execute(platformId: string): Promise<void> {
    const connection = await this.findPlatformWhatsappService.byPlatform(platformId);
    if (!connection) throw new NotFoundException({ code: WhatsappErrorCode.NOT_CONNECTED, message: 'لا يوجد رقم واتساب مرتبط بهذه المنصّة' });

    try {
      await this.whatsAppCloudService.unsubscribeApp(connection.wabaId, this.findPlatformWhatsappService.token(connection));
    } catch (error) {
      this.logger.warn(`whatsapp unsubscribe failed · ${platformId} · ${(error as Error).message}`);
    }
    await this.model.deleteOne({ _id: connection._id });
  }
}
