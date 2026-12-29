import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import { gradeByCode } from '../../attempts/utils/score-attempt.util';
import { FindExamService } from '../../exams/services/find-exam.service';
import { FindPaperExamService } from './find-paper-exam.service';
import { GradeSource, PaperMarkStatus, QuestionType } from '@academyos/enums';

@Injectable()
export class ResolvePaperMarkService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findPaperExamService: FindPaperExamService,
    private readonly findExamService: FindExamService,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    attemptId: string,
    questionId: string,
    value: string | null,
    userId: string,
  ): Promise<void> {
    const exam = await this.findPaperExamService.execute(platformId, examId);
    const attempt = Types.ObjectId.isValid(attemptId)
      ? await this.attemptModel.findOne({
          _id: new Types.ObjectId(attemptId),
          exam: exam._id,
          platform: exam.platform,
        })
      : null;
    if (!attempt) throw new NotFoundException('ورقة الطالب غير موجودة');

    const form = (await this.findExamService.forms(exam)).find(
      (item) => String(item._id) === String(attempt.form),
    );
    const question = form?.questions.find(
      (item) => String(item._id) === questionId,
    );
    const answer = attempt.answers.find(
      (item) => String(item.question) === questionId,
    );
    if (!form || !question || !answer || question.type === QuestionType.ESSAY)
      throw new NotFoundException('السؤال غير موجود في ورقة الطالب');

    answer.option = null;
    answer.boolean = null;
    if (value !== null) {
      if (question.type === QuestionType.TRUE_FALSE) {
        if (value !== 'true' && value !== 'false')
          throw new BadRequestException('اختيار غير صالح');
        answer.boolean = value === 'true';
      } else {
        if (!question.options.some((option) => String(option._id) === value))
          throw new BadRequestException('اختيار غير صالح');
        answer.option = new Types.ObjectId(value);
      }
    }

    const now = new Date();
    gradeByCode(question, answer, now);
    answer.source = GradeSource.MANUAL;
    answer.mark = value === null ? PaperMarkStatus.BLANK : PaperMarkStatus.OK;
    answer.gradedBy = new Types.ObjectId(userId);
    answer.answeredAt = value === null ? null : (answer.answeredAt ?? now);

    await this.settleAttemptService.recompute(attempt, form, exam);
  }
}
