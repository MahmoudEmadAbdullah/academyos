import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RemindExpiringSubscriptionsService } from 'src/domains/tuition/tuition/services';

@Injectable()
export class StudentRenewalRemindersJob {
  static readonly jobName = 'student-renewal-reminders';
  static readonly schedule = '0 10 * * *';

  private readonly logger = new Logger(StudentRenewalRemindersJob.name);

  constructor(private readonly remindService: RemindExpiringSubscriptionsService) {}

  define(agenda: Agenda): void {
    agenda.define(StudentRenewalRemindersJob.jobName, async () => {
      try {
        const sent = await this.remindService.execute();
        if (sent) this.logger.log(`student renewal reminders · ${sent}`);
      } catch (error) {
        this.logger.error(`student-renewal-reminders failed · ${(error as Error).message}`);
      }
    });
  }
}
