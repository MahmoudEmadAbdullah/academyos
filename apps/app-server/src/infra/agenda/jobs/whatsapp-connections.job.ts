import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { CheckWhatsappConnectionsService } from 'src/domains/guardians/services';

@Injectable()
export class WhatsappConnectionsJob {
  static readonly jobName = 'whatsapp-connections';
  static readonly interval = '30 minutes';
  static readonly lockLifetime = 25 * 60 * 1000;

  private readonly logger = new Logger(WhatsappConnectionsJob.name);

  constructor(private readonly checkWhatsappConnectionsService: CheckWhatsappConnectionsService) {}

  define(agenda: Agenda): void {
    agenda.define(WhatsappConnectionsJob.jobName, { lockLifetime: WhatsappConnectionsJob.lockLifetime }, async () => {
      try {
        await this.checkWhatsappConnectionsService.execute();
      } catch (error) {
        this.logger.error(`whatsapp-connections failed · ${(error as Error).message}`);
      }
    });
  }
}
