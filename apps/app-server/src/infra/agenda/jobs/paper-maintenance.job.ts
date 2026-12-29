import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { MaintainPaperScansService } from 'src/domains/exams/paper/services';

@Injectable()
export class PaperMaintenanceJob {
  static readonly jobName = 'paper-maintenance';
  static readonly interval = '15 minutes';
  static readonly lockLifetime = 10 * 60 * 1000;

  private readonly logger = new Logger(PaperMaintenanceJob.name);

  constructor(private readonly maintainPaperScansService: MaintainPaperScansService) {}

  define(agenda: Agenda): void {
    agenda.define(PaperMaintenanceJob.jobName, { lockLifetime: PaperMaintenanceJob.lockLifetime }, async () => {
      try {
        const done = await this.maintainPaperScansService.execute();
        if (done.requeued || done.purged) this.logger.log(`paper scans · requeued ${done.requeued} · purged ${done.purged} · reading ${done.reading}`);
      } catch (error) {
        this.logger.error(`paper-maintenance failed · ${(error as Error).message}`);
      }
    });
  }
}
