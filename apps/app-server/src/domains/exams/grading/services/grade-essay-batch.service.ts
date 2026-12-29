import { HttpException, Injectable, Logger } from '@nestjs/common';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AI_GRADING_MIN_CONFIDENCE } from 'src/shared/constants';
import { AiProviderType, AiService } from 'src/infra/ai';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import { scoreFromRubric } from '../../attempts/utils/score-attempt.util';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import { GradeEssaysMessage } from '../dto/grade-essays.message';
import {
  buildEssayGradingPrompt,
  parseEssayGradingReply,
} from '../utils/essay-grading-prompt.util';
import { ExamGradingMode, GradeSource, QuestionType } from '@academyos/enums';

@Injectable()
export class GradeEssayBatchService {
  private readonly logger = new Logger(GradeEssayBatchService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly aiService: AiService,
    private readonly settleAttemptService: SettleAttemptService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(message: GradeEssaysMessage): Promise<void> {
    if (
      ![message.exam, message.form, message.question].every((id) =>
        Types.ObjectId.isValid(id),
      )
    )
      return;

    const exam = await this.examModel.findOne({
      _id: message.exam,
      deleted: false,
    });
    const form = exam
      ? await this.formModel.findOne({ _id: message.form, exam: exam._id })
      : null;
    const question = form?.questions.find(
      (item) => String(item._id) === message.question,
    );
    if (!exam || !form || !question || question.type !== QuestionType.ESSAY)
      return;
    if (exam.gradingMode === ExamGradingMode.MANUAL) return;

    const questionId = question._id;
    const attempts = await this.attemptModel.find({
      exam: exam._id,
      form: form._id,
      answers: {
        $elemMatch: {
          question: questionId,
          score: null,
          textHash: { $in: message.items.map((item) => item.hash) },
        },
      },
    });

    const waiting = new Set<string>();
    for (const attempt of attempts) {
      for (const answer of attempt.answers) {
        if (
          String(answer.question) === String(questionId) &&
          answer.score === null &&
          answer.textHash
        ) {
          waiting.add(answer.textHash);
        }
      }
    }

    const items = message.items
      .filter((item) => waiting.has(item.hash))
      .map((item, index) => ({ ...item, id: index + 1 }));
    if (!items.length) return;

    try {
      await this.platformEntitlementsService.consumeQuota(
        { _id: exam.platform },
        'ai_essay_grading',
        items.length,
      );
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      this.logger.warn(
        `essay grading skipped · exam ${message.exam} · quota · ${error.message}`,
      );
      return;
    }

    const prompt = buildEssayGradingPrompt(question, items);
    const provider =
      process.env.ATLAS_PROVIDER === 'chatgpt'
        ? AiProviderType.CHATGPT
        : AiProviderType.DEEPSEEK;

    let reply: unknown;
    try {
      reply = await this.aiService.generateJson<unknown>({ prompt, provider });
    } catch (error) {
      this.logger.warn(
        `essay grading skipped · exam ${message.exam} · ${(error as Error).message}`,
      );
      return;
    }

    const graded = parseEssayGradingReply(
      reply,
      question,
      items.map((item) => item.id),
    );
    const resultOf = new Map(
      items
        .filter((item) => graded.has(item.id))
        .map((item) => [item.hash, graded.get(item.id)!]),
    );

    const now = new Date();
    let settled = 0;

    for (const attempt of attempts) {
      let touched = false;

      for (const answer of attempt.answers) {
        if (
          String(answer.question) !== String(questionId) ||
          answer.score !== null ||
          !answer.textHash
        )
          continue;
        const result = resultOf.get(answer.textHash);
        if (!result) continue;

        if (result.marks) {
          answer.rubric = question.rubric.map((point, index) => ({
            point: point._id,
            state: result.marks![index],
          }));
          answer.score = scoreFromRubric(question, answer.rubric);
        } else {
          answer.score =
            Math.round((result.fraction ?? 0) * question.score * 2) / 2;
        }

        answer.aiScore = answer.score;
        answer.source = GradeSource.AI;
        answer.confidence = result.confidence;
        answer.reason = result.reason;
        answer.gradedAt = now;
        answer.needsReview =
          exam.gradingMode === ExamGradingMode.AI_REVIEW ||
          result.confidence < AI_GRADING_MIN_CONFIDENCE;

        touched = true;
        settled += 1;
      }

      if (touched)
        await this.settleAttemptService.recompute(attempt, form, exam);
    }

    await this.examModel.updateOne(
      { _id: exam._id },
      {
        $inc: {
          'aiUsage.calls': 1,
          'aiUsage.answers': items.length,
          'aiUsage.skipped': Math.max(0, settled - resultOf.size),
          'aiUsage.estimatedTokens': Math.ceil(
            (prompt.length + JSON.stringify(reply ?? '').length) / 4,
          ),
        },
        $set: { 'aiUsage.lastRunAt': now },
      },
    );
    if (settled)
      this.notifyService.essaysGraded(
        exam.platform,
        {
          _id: exam._id,
          title: exam.title,
          course: exam.course,
        },
        settled,
        cairoDay(now),
      );
  }
}
