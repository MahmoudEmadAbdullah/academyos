import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { RunSessionRemindersService } from 'src/domains/courses/schedule/services';

@Injectable()
export class SessionRemindersJob {
  static readonly jobName = 'session-reminders';
  static readonly interval = '5 minutes';
  static readonly lockLifetime = 4 * 60_000;

  private readonly logger = new Logger(SessionRemindersJob.name);

  constructor(private readonly runSessionRemindersService: RunSessionRemindersService) {}

  define(agenda: Agenda): void {
    agenda.define(SessionRemindersJob.jobName, { lockLifetime: SessionRemindersJob.lockLifetime }, async () => {
      try {
        const sent = await this.runSessionRemindersService.execute();
        if (sent) this.logger.log(`session reminders sent · ${sent}`);
      } catch (error) {
        this.logger.error(`session-reminders failed · ${(error as Error).message}`);
      }
    });
  }
}
