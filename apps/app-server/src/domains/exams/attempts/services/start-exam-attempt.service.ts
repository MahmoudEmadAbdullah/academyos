import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ExamEvents } from 'src/domains/events/events/emitters';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../schemas/exam-attempt.schema';
import {
  FindStudentAttemptService,
  StudentAttemptContext,
} from './find-student-attempt.service';
import { ExamDelivery, ExamStatus, QuestionType } from '@academyos/enums';

const shuffled = <T>(items: T[]): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

@Injectable()
export class StartExamAttemptService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findStudentAttemptService: FindStudentAttemptService,
    private readonly examEvents: ExamEvents,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    examId: string,
  ): Promise<StudentAttemptContext> {
    const context = await this.findStudentAttemptService.execute(
      platformId,
      platformAccountId,
      examId,
    );
    if (context.attempt) return context;

    const { exam } = context;
    if (exam.delivery === ExamDelivery.PAPER)
      throw new BadRequestException('هذا الامتحان ورقي، ولا يُؤدّى على الموقع');
    const now = new Date();
    if (
      exam.status !== ExamStatus.PUBLISHED ||
      !exam.opensAt ||
      !exam.closesAt
    ) {
      throw new BadRequestException('الامتحان مغلق');
    }
    if (now < exam.opensAt)
      throw new BadRequestException('لم يبدأ الامتحان بعد');
    if (now >= exam.closesAt)
      throw new BadRequestException('انتهى وقت الامتحان');

    const forms = await this.formModel
      .find({ exam: exam._id })
      .sort({ index: 1 });
    if (!forms.length)
      throw new BadRequestException('لا توجد نماذج لهذا الامتحان');

    const before = await this.examModel.findOneAndUpdate(
      { _id: exam._id },
      { $inc: { assignSeq: 1 } },
      { new: false },
    );
    const form = forms[(before?.assignSeq ?? 0) % forms.length];

    const byDuration = exam.durationMin
      ? new Date(now.getTime() + exam.durationMin * 60_000)
      : exam.closesAt;

    const optionOrder: Record<string, string[]> = {};
    for (const question of form.questions) {
      if (question.type !== QuestionType.MCQ) continue;
      const ids = question.options.map((option) => String(option._id));
      optionOrder[String(question._id)] = exam.shuffleOptions
        ? shuffled(ids)
        : ids;
    }

    try {
      const attempt = await this.attemptModel.create({
        platform: exam.platform,
        exam: exam._id,
        form: form._id,
        platformAccount: new Types.ObjectId(platformAccountId),
        startedAt: now,
        dueAt: byDuration < exam.closesAt ? byDuration : exam.closesAt,
        order: exam.shuffleQuestions
          ? shuffled(form.questions.map((q) => q._id))
          : form.questions.map((q) => q._id),
        optionOrder,
        maxScore: form.questions.reduce(
          (sum, question) => sum + question.score,
          0,
        ),
      });

      this.examEvents.started({
        platform: exam.platform,
        exam: exam._id,
        platformAccount: platformAccountId,
      });
      return { exam, attempt, form };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return this.findStudentAttemptService.execute(
        platformId,
        platformAccountId,
        examId,
      );
    }
  }
}
