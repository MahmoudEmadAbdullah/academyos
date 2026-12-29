import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { CloseExamService } from 'src/domains/exams/exams/services';

@Injectable()
export class ExamClosingJob {
  static readonly jobName = 'exam-closing';
  static readonly interval = '1 minute';
  static readonly lockLifetime = 3 * 60 * 1000;

  private readonly logger = new Logger(ExamClosingJob.name);

  constructor(private readonly closeExamService: CloseExamService) {}

  define(agenda: Agenda): void {
    agenda.define(ExamClosingJob.jobName, { lockLifetime: ExamClosingJob.lockLifetime }, async () => {
      try {
        const done = await this.closeExamService.closeDue();
        if (done.exams || done.attempts) this.logger.log(`closed ${done.exams} exams · submitted ${done.attempts} attempts`);
      } catch (error) {
        this.logger.error(`exam-closing failed · ${(error as Error).message}`);
      }
    });
  }
}
