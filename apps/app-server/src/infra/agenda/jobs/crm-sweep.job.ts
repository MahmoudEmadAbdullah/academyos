import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { CrmSweepService } from 'src/domains/crm/crm/services';

@Injectable()
export class CrmSweepJob {
  static readonly jobName = 'crm-sweep';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(CrmSweepJob.name);

  constructor(private readonly crmSweepService: CrmSweepService) {}

  define(agenda: Agenda): void {
    agenda.define(CrmSweepJob.jobName, { lockLifetime: CrmSweepJob.lockLifetime }, async () => {
      try {
        const result = await this.crmSweepService.execute();
        const moved = Object.entries(result).filter(([, value]) => value > 0);
        if (moved.length) this.logger.log(`crm sweep · ${moved.map(([key, value]) => `${key} ${value}`).join(' · ')}`);
      } catch (error) {
        this.logger.error(`crm-sweep failed · ${(error as Error).message}`);
      }
    });
  }
}
