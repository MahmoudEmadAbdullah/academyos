import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GUARDIAN_TEMPLATE_BODIES, GUARDIAN_TEMPLATE_DEFAULTS } from 'src/shared/constants';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { WhatsAppApiError, WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { PlatformWhatsapp, PlatformWhatsappDocument } from '../schemas/platform-whatsapp.schema';
import { templateStatusOf } from '../utils/whatsapp-connection.util';
import { FindPlatformWhatsappService } from './find-platform-whatsapp.service';
import { GuardianMessageKind, WhatsappConnectionStatus } from '@academyos/enums';

@Injectable()
export class CheckWhatsappConnectionsService {
  private readonly logger = new Logger(CheckWhatsappConnectionsService.name);

  constructor(
    @InjectModel(PlatformWhatsapp.name) private readonly model: Model<PlatformWhatsappDocument>,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(): Promise<number> {
    let checked = 0;
    for await (const connection of this.model.find().cursor()) {
      await this.check(connection);
      checked += 1;
    }
    return checked;
  }

  async check(connection: PlatformWhatsappDocument): Promise<PlatformWhatsappDocument> {
    const token = this.findPlatformWhatsappService.token(connection);
    try {
      await this.submitMissing(connection, token);
      const remote = await this.whatsAppCloudService.templates(connection.wabaId, token);
      for (const row of connection.templates) {
        const found = remote.find((item) => item.name === GUARDIAN_TEMPLATE_DEFAULTS[row.kind] && item.language === row.language);
        if (!found) continue;
        row.status = templateStatusOf(found.status);
        row.rejectedReason = found.rejectedReason;
      }
      connection.status = WhatsappConnectionStatus.CONNECTED;
      connection.lastError = null;
    } catch (error) {
      const message = (error as Error).message.slice(0, 300);
      this.logger.warn(`whatsapp check failed · ${String(connection.platform)} · ${message}`);
      connection.lastError = message;
      if (error instanceof WhatsAppApiError && error.auth && connection.status !== WhatsappConnectionStatus.BROKEN) {
        connection.status = WhatsappConnectionStatus.BROKEN;
        this.notifyService.whatsappBroken(connection.platform, connection.displayPhone ?? '', new Date());
      }
    }
    connection.lastCheckedAt = new Date();
    connection.markModified('templates');
    return connection.save();
  }

  async submitMissing(connection: PlatformWhatsappDocument, token: string): Promise<void> {
    for (const row of connection.templates) {
      if (row.submitted) continue;
      const template = GUARDIAN_TEMPLATE_BODIES[row.kind as GuardianMessageKind][row.language as 'ar' | 'en'];
      try {
        await this.whatsAppCloudService.createTemplate(connection.wabaId, token, {
          name: GUARDIAN_TEMPLATE_DEFAULTS[row.kind],
          language: row.language,
          body: template.body,
          example: template.example,
        });
        row.submitted = true;
      } catch (error) {
        if (error instanceof WhatsAppApiError && error.auth) throw error;
        this.logger.warn(`whatsapp template failed · ${row.kind}/${row.language} · ${(error as Error).message}`);
      }
    }
  }
}
