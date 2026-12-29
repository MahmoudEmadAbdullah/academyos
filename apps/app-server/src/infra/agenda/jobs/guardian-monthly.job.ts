import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunGuardianMonthlyService } from 'src/domains/guardians/services';

@Injectable()
export class GuardianMonthlyJob {
  static readonly jobName = 'guardian-monthly';
  static readonly interval = '1 hour';
  static readonly lockLifetime = 15 * 60 * 1000;

  private readonly logger = new Logger(GuardianMonthlyJob.name);

  constructor(private readonly runGuardianMonthlyService: RunGuardianMonthlyService) {}

  define(agenda: Agenda): void {
    agenda.define(GuardianMonthlyJob.jobName, { lockLifetime: GuardianMonthlyJob.lockLifetime }, async () => {
      try {
        const sent = await this.runGuardianMonthlyService.execute();
        if (sent) this.logger.log(`guardian-monthly · ${sent} messages`);
      } catch (error) {
        this.logger.error(`guardian-monthly failed · ${(error as Error).message}`);
      }
    });
  }
}
