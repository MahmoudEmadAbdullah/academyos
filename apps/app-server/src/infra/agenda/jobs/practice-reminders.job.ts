import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunPracticeRemindersService } from 'src/domains/retention/services';

@Injectable()
export class PracticeRemindersJob {
  static readonly jobName = 'practice-reminders';
  static readonly schedule = '0 19 * * *';

  private readonly logger = new Logger(PracticeRemindersJob.name);

  constructor(private readonly runPracticeRemindersService: RunPracticeRemindersService) {}

  define(agenda: Agenda): void {
    agenda.define(PracticeRemindersJob.jobName, async () => {
      try {
        const sent = await this.runPracticeRemindersService.execute();
        if (sent) this.logger.log(`practice reminders sent · ${sent}`);
      } catch (error) {
        this.logger.error(`practice-reminders failed · ${(error as Error).message}`);
      }
    });
  }
}
