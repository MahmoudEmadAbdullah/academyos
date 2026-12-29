import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import { Exam, ExamDocument } from '../../../exams/schemas/exam.schema';
import { PaperGradeMessage } from '../../dto/paper-grade.message';
import { GradePaperAnswersService } from './grade-paper-answers.service';
import { ExamDelivery, ExamStatus } from '@academyos/enums';

@Injectable()
export class PaperGradingQueueService {
  private readonly logger = new Logger(PaperGradingQueueService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    private readonly rabbitMqService: RabbitMqService,
    private readonly gradePaperAnswersService: GradePaperAnswersService,
  ) {}

  async enqueue(examId: string | Types.ObjectId): Promise<void> {
    const message: PaperGradeMessage = { exam: String(examId) };
    if (
      await this.rabbitMqService.pushToQueue(QUEUES.EXAM_PAPER_GRADE, message, {
        useDLQ: true,
      })
    )
      return;

    this.logger.warn(
      `paper grade queue down · grading inline · ${message.exam}`,
    );
    void this.gradePaperAnswersService
      .execute(message)
      .catch((error: Error) =>
        this.logger.error(
          `paper grading inline failed · ${message.exam} · ${error.message}`,
        ),
      );
  }

  async sweep(): Promise<number> {
    const exams = await this.examModel
      .find({
        delivery: ExamDelivery.PAPER,
        deleted: false,
        'paper.aiReading': true,
        status: { $ne: ExamStatus.DRAFT },
        resultsReleasedAt: null,
      })
      .select('_id')
      .limit(100)
      .lean();
    for (const exam of exams) await this.enqueue(exam._id);
    return exams.length;
  }
}
