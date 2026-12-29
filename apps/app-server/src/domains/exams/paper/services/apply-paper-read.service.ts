import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import {
  emptyAnswer,
  gradeByCode,
} from '../../attempts/utils/score-attempt.util';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { ExamFormDocument } from '../../exams/schemas/exam-form.schema';
import { PaperPageRead } from '../schemas/paper-loose-sheet.schema';
import { AttemptStatus, ExamDelivery, PaperMarkStatus, QuestionType } from '@academyos/enums';

@Injectable()
export class ApplyPaperReadService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    exam: ExamDocument,
    form: ExamFormDocument,
    platformAccount: Types.ObjectId,
    sheetPage: number,
    read: PaperPageRead,
  ): Promise<{ attempt: ExamAttemptDocument; review: number }> {
    const attempt = await this.attemptFor(exam, form, platformAccount);
    const now = new Date();
    const questionOf = new Map(
      form.questions.map((question) => [String(question._id), question]),
    );
    const answerOf = (questionId: string) => {
      const found = attempt.answers.find(
        (item) => String(item.question) === questionId,
      );
      if (found) return found;
      attempt.answers.push(emptyAnswer(questionOf.get(questionId)!));
      return attempt.answers[attempt.answers.length - 1];
    };
    let review = 0;

    for (const row of read.rows) {
      const question = questionOf.get(row.question);
      if (!question) continue;
      const answer = answerOf(row.question);
      if (answer.gradedBy) continue;

      answer.mark = row.status;
      answer.option = null;
      answer.boolean = null;
      answer.answeredAt = row.status === PaperMarkStatus.BLANK ? null : now;
      if (row.value !== null) {
        if (question.type === QuestionType.TRUE_FALSE)
          answer.boolean = row.value === 'true';
        else answer.option = new Types.ObjectId(row.value);
      }

      if (
        row.status === PaperMarkStatus.OK ||
        row.status === PaperMarkStatus.BLANK
      ) {
        answer.crop = null;
        gradeByCode(question, answer, now);
        continue;
      }

      answer.score = null;
      answer.source = null;
      answer.needsReview = true;
      answer.crop = read.crops[row.question] ?? null;
      review += 1;
    }

    for (const questionId of read.boxes) {
      if (!questionOf.has(questionId)) continue;
      const answer = answerOf(questionId);
      if (answer.gradedBy) continue;

      answer.crop = read.crops[questionId] ?? null;
      answer.score = null;
      answer.source = null;
      answer.needsReview = true;
      answer.answeredAt = now;
      answer.mark = null;
    }

    attempt.markModified('answers');
    attempt.paperPages = [
      ...(attempt.paperPages ?? []).filter((item) => item.page !== sheetPage),
      { page: sheetPage, scan: read.scan, at: now },
    ];
    await this.settleAttemptService.recompute(attempt, form, exam);
    return { attempt, review };
  }

  private async attemptFor(
    exam: ExamDocument,
    form: ExamFormDocument,
    platformAccount: Types.ObjectId,
  ): Promise<ExamAttemptDocument> {
    const filter = { exam: exam._id, platformAccount };
    const existing = await this.attemptModel.findOne(filter);
    if (existing) return existing;

    const now = new Date();
    try {
      return await this.attemptModel.create({
        platform: exam.platform,
        exam: exam._id,
        form: form._id,
        platformAccount,
        delivery: ExamDelivery.PAPER,
        status: AttemptStatus.SUBMITTED,
        startedAt: now,
        dueAt: now,
        submittedAt: now,
        order: form.questions.map((question) => question._id),
        answers: form.questions.map(emptyAnswer),
        maxScore: form.questions.reduce(
          (sum, question) => sum + question.score,
          0,
        ),
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      return (await this.attemptModel.findOne(filter))!;
    }
  }
}
