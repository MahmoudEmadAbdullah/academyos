import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import { RunExamAiGradingService } from '../../grading/services/run-exam-ai-grading.service';
import { Exam, ExamDocument } from '../schemas/exam.schema';
import { FindExamService } from './find-exam.service';
import { AttemptStatus, ExamDelivery, ExamStatus } from '@academyos/enums';

@Injectable()
export class CloseExamService {
  private readonly logger = new Logger(CloseExamService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
    private readonly settleAttemptService: SettleAttemptService,
    private readonly runExamAiGradingService: RunExamAiGradingService,
  ) {}

  async execute(platformId: string, examId: string): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.status !== ExamStatus.PUBLISHED)
      throw new BadRequestException('الامتحان غير مفتوح');

    await this.finish(exam);
    return exam;
  }

  async finish(exam: ExamDocument, now = new Date()): Promise<void> {
    exam.status = ExamStatus.CLOSED;
    if (!exam.closesAt || exam.closesAt > now) exam.closesAt = now;
    await exam.save();

    const forms = await this.findExamService.forms(exam);
    const formOf = new Map(forms.map((form) => [String(form._id), form]));

    const open = await this.attemptModel.find({
      exam: exam._id,
      status: AttemptStatus.IN_PROGRESS,
    });
    for (const attempt of open) {
      const form = formOf.get(String(attempt.form));
      if (form)
        await this.settleAttemptService.submit(attempt, form, exam, now);
    }

    if (exam.delivery === ExamDelivery.PAPER) return;

    try {
      await this.runExamAiGradingService.execute(exam);
    } catch (error) {
      this.logger.warn(
        `ai grading not queued · exam ${String(exam._id)} · ${(error as Error).message}`,
      );
    }
  }

  async closeDue(
    now = new Date(),
  ): Promise<{ exams: number; attempts: number }> {
    const due = await this.examModel
      .find({
        status: ExamStatus.PUBLISHED,
        deleted: false,
        closesAt: { $lte: now },
      })
      .limit(50);
    for (const exam of due) await this.finish(exam, now);

    const late = await this.attemptModel
      .find({ status: AttemptStatus.IN_PROGRESS, dueAt: { $lte: now } })
      .limit(500);
    let attempts = 0;
    for (const attempt of late) {
      const exam = await this.examModel.findById(attempt.exam);
      const form = exam
        ? (await this.findExamService.forms(exam)).find(
            (item) => String(item._id) === String(attempt.form),
          )
        : null;
      if (!exam || !form) continue;

      await this.settleAttemptService.submit(attempt, form, exam, now);
      attempts += 1;
    }

    return { exams: due.length, attempts };
  }
}
