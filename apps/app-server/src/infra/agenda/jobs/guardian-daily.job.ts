import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunGuardianDailyService } from 'src/domains/guardians/services';

@Injectable()
export class GuardianDailyJob {
  static readonly jobName = 'guardian-daily';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 15 * 60 * 1000;

  private readonly logger = new Logger(GuardianDailyJob.name);

  constructor(private readonly runGuardianDailyService: RunGuardianDailyService) {}

  define(agenda: Agenda): void {
    agenda.define(GuardianDailyJob.jobName, { lockLifetime: GuardianDailyJob.lockLifetime }, async () => {
      try {
        const written = await this.runGuardianDailyService.execute();
        if (written) this.logger.log(`guardian-daily · ${written} reports`);
      } catch (error) {
        this.logger.error(`guardian-daily failed · ${(error as Error).message}`);
      }
    });
  }
}
