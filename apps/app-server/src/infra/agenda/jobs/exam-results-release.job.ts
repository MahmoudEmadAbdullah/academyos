import { Injectable, Logger } from '@nestjs/common';
import { Agenda } from 'agenda';
import { ManageExamResultsService } from 'src/domains/exams/exams/services/manage-exam-results.service';

@Injectable()
export class ExamResultsReleaseJob {
  static readonly jobName = 'exam-results-release';
  static readonly interval = '1 minute';
  static readonly lockLifetime = 50_000;

  private readonly logger = new Logger(ExamResultsReleaseJob.name);

  constructor(private readonly manageExamResultsService: ManageExamResultsService) {}

  define(agenda: Agenda): void {
    agenda.define(ExamResultsReleaseJob.jobName, { lockLifetime: ExamResultsReleaseJob.lockLifetime }, async () => {
      try {
        const released = await this.manageExamResultsService.releaseDue();
        if (released) this.logger.log(`scheduled results released · ${released}`);
      } catch (error) {
        this.logger.error(`exam-results-release failed · ${(error as Error).message}`);
      }
    });
  }
}
