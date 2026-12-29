import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { CloseAttendanceService } from 'src/domains/attendance/attendance/services';

@Injectable()
export class AttendanceCloseJob {
  static readonly jobName = 'attendance-close';
  static readonly interval = '1 minute';
  static readonly lockLifetime = 50_000;

  private readonly logger = new Logger(AttendanceCloseJob.name);

  constructor(private readonly closeAttendanceService: CloseAttendanceService) {}

  define(agenda: Agenda): void {
    agenda.define(AttendanceCloseJob.jobName, { lockLifetime: AttendanceCloseJob.lockLifetime }, async () => {
      try {
        const closed = await this.closeAttendanceService.execute();
        if (closed) this.logger.log(`attendance closed · ${closed} session(s)`);
      } catch (error) {
        this.logger.error(`attendance-close failed · ${(error as Error).message}`);
      }
    });
  }
}
