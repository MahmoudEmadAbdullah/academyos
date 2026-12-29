import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { SweepCommunityModerationService } from 'src/domains/community/community/services';

@Injectable()
export class CommunityModerationJob {
  static readonly jobName = 'community-moderation-sweep';
  static readonly interval = '10 minutes';
  static readonly lockLifetime = 5 * 60 * 1000;

  private readonly logger = new Logger(CommunityModerationJob.name);

  constructor(private readonly sweepCommunityModerationService: SweepCommunityModerationService) {}

  define(agenda: Agenda): void {
    agenda.define(CommunityModerationJob.jobName, { lockLifetime: CommunityModerationJob.lockLifetime }, async () => {
      try {
        const sent = await this.sweepCommunityModerationService.execute();
        if (sent) this.logger.log(`community moderation re-queued · ${sent}`);
      } catch (error) {
        this.logger.error(`community-moderation-sweep failed · ${(error as Error).message}`);
      }
    });
  }
}
