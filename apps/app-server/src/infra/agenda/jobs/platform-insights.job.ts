import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunWeeklyInsightsService } from 'src/domains/intelligence/platform-insights/services';

@Injectable()
export class PlatformInsightsJob {
  static readonly jobName = 'platform-insights';
  static readonly schedule = '30 3 * * 0';
  static readonly lockLifetime = 2 * 60 * 60 * 1000;

  private readonly logger = new Logger(PlatformInsightsJob.name);

  constructor(private readonly runWeeklyInsightsService: RunWeeklyInsightsService) {}

  define(agenda: Agenda): void {
    agenda.define(PlatformInsightsJob.jobName, { lockLifetime: PlatformInsightsJob.lockLifetime }, async () => {
      try {
        await this.runWeeklyInsightsService.execute();
      } catch (error) {
        this.logger.error(`platform-insights failed · ${(error as Error).message}`);
      }
    });
  }
}
