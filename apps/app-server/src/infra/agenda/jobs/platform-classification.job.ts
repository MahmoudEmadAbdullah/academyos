import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunPlatformClassificationService } from 'src/domains/intelligence/platform-health/services';

@Injectable()
export class PlatformClassificationJob {
  static readonly jobName = 'platform-classification';
  static readonly schedule = '30 2 * * *';

  private readonly logger = new Logger(PlatformClassificationJob.name);

  constructor(private readonly runPlatformClassificationService: RunPlatformClassificationService) {}

  define(agenda: Agenda): void {
    agenda.define(PlatformClassificationJob.jobName, async () => {
      try {
        await this.runPlatformClassificationService.execute();
      } catch (error) {
        this.logger.error(`platform-classification failed · ${(error as Error).message}`);
      }
    });
  }
}
