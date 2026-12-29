import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Exam, ExamDocument } from '../../../exams/schemas/exam.schema';
import { FindPaperExamService } from '../../services/find-paper-exam.service';
import { PaperGradingQueueService } from './paper-grading-queue.service';
import { PaperAnswerScript } from '@academyos/enums';

@Injectable()
export class SetPaperAiReadingService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly paperGradingQueueService: PaperGradingQueueService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    input: { aiReading?: boolean; answerScript?: PaperAnswerScript },
  ): Promise<ExamDocument> {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    exam.paper = {
      ...(exam.paper ?? {
        essayLines: null,
        answerScript: null,
        aiReading: false,
        aiLockUntil: null,
      }),
      ...(input.aiReading !== undefined ? { aiReading: input.aiReading } : {}),
      ...(input.answerScript !== undefined
        ? { answerScript: input.answerScript }
        : {}),
    };
    exam.markModified('paper');
    await exam.save();

    if (exam.paper.aiReading)
      await this.paperGradingQueueService.enqueue(exam._id);
    return exam;
  }
}
