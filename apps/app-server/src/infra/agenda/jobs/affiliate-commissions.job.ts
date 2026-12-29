import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RecordAffiliateCommissionsService } from 'src/domains/affiliates/affiliates/services';

@Injectable()
export class AffiliateCommissionsJob {
  static readonly jobName = 'affiliate-commissions';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(AffiliateCommissionsJob.name);

  constructor(private readonly recordAffiliateCommissionsService: RecordAffiliateCommissionsService) {}

  define(agenda: Agenda): void {
    agenda.define(AffiliateCommissionsJob.jobName, { lockLifetime: AffiliateCommissionsJob.lockLifetime }, async () => {
      try {
        const { awarded, reversed } = await this.recordAffiliateCommissionsService.execute();
        if (awarded || reversed) this.logger.log(`affiliate commissions · awarded ${awarded} · reversed ${reversed}`);
      } catch (error) {
        this.logger.error(`affiliate-commissions failed · ${(error as Error).message}`);
      }
    });
  }
}
