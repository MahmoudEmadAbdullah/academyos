import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Exam } from '../schemas/exam.schema';
import { examClosed, resultsOpen } from '../utils/result-visibility.util';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import { ExamDocument } from '../schemas/exam.schema';
import { FindExamService } from './find-exam.service';
import { AttemptStatus, ExamResultPolicy, ExamStatus, VoidPolicy } from '@academyos/enums';

@Injectable()
export class ManageExamResultsService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    private readonly findExamService: FindExamService,
    private readonly settleAttemptService: SettleAttemptService,
    private readonly notifyService: NotifyService,
  ) {}

  async extend(
    platformId: string,
    examId: string,
    closesAt: Date,
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.status !== ExamStatus.PUBLISHED)
      throw new BadRequestException('الامتحان غير مفتوح');
    if (!exam.closesAt || closesAt <= exam.closesAt || closesAt <= new Date()) {
      throw new BadRequestException(
        'يجب أن يكون موعد التمديد بعد موعد الإغلاق الحالي',
      );
    }

    exam.closesAt = closesAt;
    await exam.save();

    const open = await this.attemptModel
      .find({ exam: exam._id, status: AttemptStatus.IN_PROGRESS })
      .select('startedAt dueAt');
    for (const attempt of open) {
      const byDuration = exam.durationMin
        ? new Date(attempt.startedAt.getTime() + exam.durationMin * 60_000)
        : closesAt;
      await this.attemptModel.updateOne(
        { _id: attempt._id },
        { $set: { dueAt: byDuration < closesAt ? byDuration : closesAt } },
      );
    }

    return exam;
  }

  async release(platformId: string, examId: string): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (!examClosed(exam, new Date()))
      throw new BadRequestException('يجب إغلاق الامتحان قبل إعلان النتيجة');
    await this.announce(exam);
    return exam;
  }

  async schedule(
    platformId: string,
    examId: string,
    releaseAt: Date | null,
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.status === ExamStatus.DRAFT)
      throw new BadRequestException(
        'يُرجى نشر الامتحان أولًا، أو ضبط النتيجة من إعداداته',
      );
    if (resultsOpen(exam, new Date()))
      throw new BadRequestException('النتيجة معلنة بالفعل');
    if (releaseAt && releaseAt <= new Date())
      throw new BadRequestException('يجب أن يكون موعد الإعلان في المستقبل');
    exam.resultPolicy = releaseAt
      ? ExamResultPolicy.SCHEDULED
      : ExamResultPolicy.MANUAL;
    exam.releaseAt = releaseAt;
    await exam.save();
    return exam;
  }

  async withdraw(
    platformId: string,
    examId: string,
    reason: string,
    by: string,
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    const text = reason.trim().slice(0, 300);
    if (!text) throw new BadRequestException('يُرجى كتابة سبب سحب الإعلان');
    if (!resultsOpen(exam, new Date()))
      throw new BadRequestException('النتيجة غير معلنة');
    exam.resultsReleasedAt = null;
    exam.releaseAt = null;
    exam.resultPolicy = ExamResultPolicy.MANUAL;
    exam.resultsWithdrawals = [
      ...(exam.resultsWithdrawals ?? []),
      { at: new Date(), by: new Types.ObjectId(by), reason: text },
    ];
    exam.markModified('resultsWithdrawals');
    await exam.save();
    return exam;
  }

  async releaseDue(now = new Date()): Promise<number> {
    const due = await this.examModel
      .find({
        deleted: false,
        resultPolicy: ExamResultPolicy.SCHEDULED,
        resultsReleasedAt: null,
        releaseAt: { $lte: now },
        $or: [{ status: ExamStatus.CLOSED }, { closesAt: { $lte: now } }],
      })
      .limit(100);
    let released = 0;
    for (const exam of due) if (await this.announce(exam, now)) released += 1;
    return released;
  }

  private async announce(
    exam: ExamDocument,
    now = new Date(),
  ): Promise<boolean> {
    if (exam.resultsReleasedAt) return false;
    const done = await this.examModel.updateOne(
      { _id: exam._id, resultsReleasedAt: null },
      { $set: { resultsReleasedAt: now } },
    );
    if (!done.modifiedCount) return false;
    exam.resultsReleasedAt = now;
    const submitted = await this.attemptModel.distinct('platformAccount', {
      exam: exam._id,
      status: { $ne: AttemptStatus.IN_PROGRESS },
    });
    this.notifyService.studentExamResult(
      exam.platform,
      { _id: exam._id, title: exam.title },
      submitted,
    );
    return true;
  }

  async voidQuestion(
    platformId: string,
    examId: string,
    source: string,
    policy: VoidPolicy | null,
  ): Promise<ExamDocument> {
    const exam = await this.findExamService.execute(platformId, examId);
    if (exam.status === ExamStatus.DRAFT)
      throw new BadRequestException('يمكن تعديل نماذج المسوّدة مباشرةً');

    const forms = await this.findExamService.forms(exam);
    if (
      !forms.some((form) =>
        form.questions.some((question) => String(question.source) === source),
      )
    ) {
      throw new NotFoundException('السؤال غير موجود في الامتحان');
    }

    exam.voided = [
      ...(exam.voided ?? []).filter((item) => String(item.question) !== source),
      ...(policy ? [{ question: new Types.ObjectId(source), policy }] : []),
    ];
    exam.markModified('voided');
    await exam.save();

    const formOf = new Map(forms.map((form) => [String(form._id), form]));
    const attempts = await this.attemptModel.find({
      exam: exam._id,
      status: { $ne: AttemptStatus.IN_PROGRESS },
    });
    for (const attempt of attempts) {
      const form = formOf.get(String(attempt.form));
      if (form)
        await this.settleAttemptService.recompute(attempt, form, exam, {
          reason: policy ? 'إلغاء سؤال' : 'التراجع عن إلغاء سؤال',
          by: null,
        });
    }

    return exam;
  }
}
