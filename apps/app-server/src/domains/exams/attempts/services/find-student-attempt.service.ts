import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../schemas/exam-attempt.schema';
import { CheckExamAccessService } from './check-exam-access.service';
import { SettleAttemptService } from './settle-attempt.service';
import { AttemptStatus, ExamStatus } from '@academyos/enums';

export interface StudentAttemptContext {
  exam: ExamDocument;
  attempt: ExamAttemptDocument | null;
  form: ExamFormDocument | null;
}

@Injectable()
export class FindStudentAttemptService {
  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly checkExamAccessService: CheckExamAccessService,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    examId: string,
  ): Promise<StudentAttemptContext> {
    const exam = Types.ObjectId.isValid(examId)
      ? await this.examModel.findOne({
          _id: new Types.ObjectId(examId),
          platform: new Types.ObjectId(platformId),
          deleted: false,
          status: { $ne: ExamStatus.DRAFT },
        })
      : null;
    if (!exam) throw new NotFoundException('الامتحان غير موجود');

    const attempt = await this.attemptModel.findOne({
      exam: exam._id,
      platformAccount: new Types.ObjectId(platformAccountId),
    });

    if (
      !attempt &&
      !(await this.checkExamAccessService.allowed(
        platformId,
        platformAccountId,
        exam,
      ))
    ) {
      throw new ForbiddenException('هذا الامتحان غير متاح لحسابك');
    }
    if (!attempt) return { exam, attempt: null, form: null };

    const form = await this.formModel.findOne({
      _id: attempt.form,
      exam: exam._id,
    });
    if (!form) throw new NotFoundException('نموذج الامتحان غير موجود');

    if (
      attempt.status === AttemptStatus.IN_PROGRESS &&
      attempt.dueAt <= new Date()
    ) {
      await this.settleAttemptService.submit(attempt, form, exam);
    }

    return { exam, attempt, form };
  }
}
