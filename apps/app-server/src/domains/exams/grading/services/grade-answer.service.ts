import { canSeeResult } from '../../exams/utils/result-visibility.util';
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
import { scoreFromRubric } from '../../attempts/utils/score-attempt.util';
import { FindExamService } from '../../exams/services/find-exam.service';
import { AttemptStatus, GradeSource, RubricState } from '@academyos/enums';

export interface GradeInput {
  marks?: Array<{ point: string; state: RubricState }> | null;
  score?: number | null;
  comment?: string | null;
  reason?: string | null;
}

@Injectable()
export class GradeAnswerService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    attemptId: string,
    questionId: string,
    input: GradeInput,
    userId: string,
  ): Promise<ExamAttemptDocument> {
    const exam = await this.findExamService.execute(platformId, examId);

    const attempt = Types.ObjectId.isValid(attemptId)
      ? await this.attemptModel.findOne({
          _id: new Types.ObjectId(attemptId),
          exam: exam._id,
          platform: exam.platform,
        })
      : null;
    if (!attempt) throw new NotFoundException('ورقة الطالب غير موجودة');
    if (attempt.status === AttemptStatus.IN_PROGRESS)
      throw new BadRequestException('ما زال الطالب يؤدّي الامتحان');

    const form = (await this.findExamService.forms(exam)).find(
      (item) => String(item._id) === String(attempt.form),
    );
    const question = form?.questions.find(
      (item) => String(item._id) === questionId,
    );
    const answer = attempt.answers.find(
      (item) => String(item.question) === questionId,
    );
    if (!form || !question || !answer)
      throw new NotFoundException('السؤال غير موجود في ورقة الطالب');
    const visible = canSeeResult(exam, attempt, new Date());
    const reason = input.reason?.trim().slice(0, 300) || null;
    if (visible && !reason) {
      throw new BadRequestException({
        code: 'GRADE_REASON_REQUIRED',
        message: 'يُرجى كتابة سبب تعديل الدرجة بعد إعلان النتيجة',
      });
    }

    if (input.marks?.length && question.rubric.length) {
      const valid = new Set(question.rubric.map((point) => String(point._id)));
      const states = new Set<string>(Object.values(RubricState));
      if (
        input.marks.some(
          (mark) => !valid.has(mark.point) || !states.has(mark.state),
        )
      ) {
        throw new BadRequestException('نقطة تصحيح غير صالحة');
      }
      answer.rubric = input.marks.map((mark) => ({
        point: new Types.ObjectId(mark.point),
        state: mark.state,
      }));
      answer.score = scoreFromRubric(question, answer.rubric);
    } else {
      const score = Number(input.score);
      if (
        input.score === null ||
        input.score === undefined ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > question.score
      ) {
        throw new BadRequestException(`الدرجة من صفر إلى ${question.score}`);
      }
      answer.score = Math.round(score * 100) / 100;
    }

    answer.source = GradeSource.MANUAL;
    answer.needsReview = false;
    answer.gradedBy = new Types.ObjectId(userId);
    answer.gradedAt = new Date();
    if (input.comment !== undefined)
      answer.reason = input.comment?.trim().slice(0, 500) || null;

    await this.settleAttemptService.recompute(
      attempt,
      form,
      exam,
      visible ? { reason: reason!, by: userId } : null,
    );
    return attempt;
  }
}
