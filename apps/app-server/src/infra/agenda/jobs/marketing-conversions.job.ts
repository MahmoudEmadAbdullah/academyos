import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RecordMarketingConversionsService } from 'src/domains/marketing/marketing/services';

@Injectable()
export class MarketingConversionsJob {
  static readonly jobName = 'marketing-conversions';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(MarketingConversionsJob.name);

  constructor(private readonly recordMarketingConversionsService: RecordMarketingConversionsService) {}

  define(agenda: Agenda): void {
    agenda.define(MarketingConversionsJob.jobName, { lockLifetime: MarketingConversionsJob.lockLifetime }, async () => {
      try {
        const { recorded, reversed } = await this.recordMarketingConversionsService.execute();
        if (recorded || reversed) this.logger.log(`marketing conversions · recorded ${recorded} · reversed ${reversed}`);
      } catch (error) {
        this.logger.error(`marketing-conversions failed · ${(error as Error).message}`);
      }
    });
  }
}
