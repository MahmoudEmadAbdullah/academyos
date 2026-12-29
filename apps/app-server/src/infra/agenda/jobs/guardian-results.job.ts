import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunGuardianResultsService } from 'src/domains/guardians/services';

@Injectable()
export class GuardianResultsJob {
  static readonly jobName = 'guardian-results';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 15 * 60 * 1000;

  private readonly logger = new Logger(GuardianResultsJob.name);

  constructor(private readonly runGuardianResultsService: RunGuardianResultsService) {}

  define(agenda: Agenda): void {
    agenda.define(GuardianResultsJob.jobName, { lockLifetime: GuardianResultsJob.lockLifetime }, async () => {
      try {
        const sent = await this.runGuardianResultsService.execute();
        if (sent) this.logger.log(`guardian-results · ${sent} messages`);
      } catch (error) {
        this.logger.error(`guardian-results failed · ${(error as Error).message}`);
      }
    });
  }
}
