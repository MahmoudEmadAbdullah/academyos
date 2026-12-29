import { HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PAPER_AI_BATCH } from 'src/shared/constants';
import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { AiImage, AiVisionService } from 'src/infra/ai';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../../attempts/services/settle-attempt.service';
import { scoreFromRubric } from '../../../attempts/utils/score-attempt.util';
import { Exam, ExamDocument } from '../../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
  FormQuestion,
} from '../../../exams/schemas/exam-form.schema';
import { PaperGradeMessage } from '../../dto/paper-grade.message';
import {
  buildPaperGradingPrompt,
  paperNeedsReview,
  parsePaperGradingReply,
} from '../utils/paper-grading-prompt.util';
import { ExamDelivery, GradeSource, PaperAnswerScript, QuestionType } from '@academyos/enums';

const LOCK_MS = 5 * 60_000;
const MAX_BATCHES = 40;

interface Pending {
  attempt: Types.ObjectId;
  question: string;
  crop: string;
}

@Injectable()
export class GradePaperAnswersService {
  private readonly logger = new Logger(GradePaperAnswersService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly aiVisionService: AiVisionService,
    private readonly awsS3Service: AwsS3Service,
    private readonly settleAttemptService: SettleAttemptService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(message: PaperGradeMessage): Promise<void> {
    if (
      !Types.ObjectId.isValid(message.exam) ||
      !this.aiVisionService.configured()
    )
      return;

    const now = new Date();
    const exam = await this.examModel.findOneAndUpdate(
      {
        _id: new Types.ObjectId(message.exam),
        deleted: false,
        delivery: ExamDelivery.PAPER,
        'paper.aiReading': true,
        $or: [
          { 'paper.aiLockUntil': null },
          { 'paper.aiLockUntil': { $lt: now } },
        ],
      },
      { $set: { 'paper.aiLockUntil': new Date(now.getTime() + LOCK_MS) } },
      { new: true },
    );
    if (!exam) return;

    let graded = 0;
    try {
      const forms = await this.formModel.find({ exam: exam._id });
      const questionOf = new Map<
        string,
        { form: ExamFormDocument; question: FormQuestion }
      >();
      for (const form of forms)
        for (const question of form.questions)
          if (question.type === QuestionType.ESSAY)
            questionOf.set(String(question._id), { form, question });

      for (let batches = 0; batches < MAX_BATCHES;) {
        const pending = await this.pending(exam, [...questionOf.keys()]);
        if (!pending.length) break;

        const byQuestion = new Map<string, Pending[]>();
        for (const row of pending)
          byQuestion.set(row.question, [
            ...(byQuestion.get(row.question) ?? []),
            row,
          ]);

        for (const [questionId, rows] of byQuestion) {
          for (
            let start = 0;
            start < rows.length && batches < MAX_BATCHES;
            start += PAPER_AI_BATCH
          ) {
            const target = questionOf.get(questionId)!;
            const done = await this.batch(
              exam,
              target.form,
              target.question,
              rows.slice(start, start + PAPER_AI_BATCH),
            );
            if (done === null) return;
            graded += done;
            batches += 1;
            await this.examModel.updateOne(
              { _id: exam._id },
              { $set: { 'paper.aiLockUntil': new Date(Date.now() + LOCK_MS) } },
            );
          }
        }
      }
    } finally {
      await this.examModel.updateOne(
        { _id: exam._id },
        { $set: { 'paper.aiLockUntil': null } },
      );
      if (graded)
        this.notifyService.essaysGraded(
          exam.platform,
          {
            _id: exam._id,
            title: exam.title,
            course: exam.course,
          },
          graded,
          cairoDay(new Date()),
        );
    }
  }

  private async pending(
    exam: ExamDocument,
    essayIds: string[],
  ): Promise<Pending[]> {
    if (!essayIds.length) return [];
    const rows = await this.attemptModel.aggregate<{
      _id: Types.ObjectId;
      answers: { question: Types.ObjectId; crop: string };
    }>([
      { $match: { exam: exam._id } },
      { $unwind: '$answers' },
      {
        $match: {
          'answers.question': {
            $in: essayIds.map((id) => new Types.ObjectId(id)),
          },
          'answers.crop': { $type: 'string' },
          'answers.score': null,
          'answers.gradedBy': null,
          'answers.aiTriedAt': null,
        },
      },
      { $limit: PAPER_AI_BATCH * 25 },
      { $project: { 'answers.question': 1, 'answers.crop': 1 } },
    ]);
    return rows.map((row) => ({
      attempt: row._id,
      question: String(row.answers.question),
      crop: row.answers.crop,
    }));
  }

  private async batch(
    exam: ExamDocument,
    form: ExamFormDocument,
    question: FormQuestion,
    rows: Pending[],
  ): Promise<number | null> {
    const now = new Date();
    for (const row of rows) {
      await this.attemptModel.updateOne(
        { _id: row.attempt },
        { $set: { 'answers.$[a].aiTriedAt': now } },
        {
          arrayFilters: [
            {
              'a.question': new Types.ObjectId(row.question),
              'a.aiTriedAt': null,
            },
          ],
        },
      );
    }

    try {
      await this.platformEntitlementsService.consumeQuota(
        { _id: exam.platform },
        'ai_essay_grading',
        rows.length,
      );
    } catch (error) {
      if (!(error instanceof HttpException)) throw error;
      this.logger.warn(
        `paper reading stopped · exam ${String(exam._id)} · quota · ${error.message}`,
      );
      return null;
    }

    const images: AiImage[] = [];
    for (let i = 0; i < rows.length; i++) {
      try {
        images.push({
          id: i + 1,
          mimetype: 'image/png',
          data: await this.awsS3Service.getFile({ key: rows[i].crop }),
        });
      } catch (error) {
        this.logger.warn(
          `paper crop missing · ${rows[i].crop} · ${(error as Error).message}`,
        );
      }
    }
    if (!images.length) return 0;

    const ids = images.map((image) => image.id);
    const script = exam.paper?.answerScript ?? PaperAnswerScript.AR;
    const prompt = buildPaperGradingPrompt(question, ids, script);

    let reply: unknown;
    let tokens = 0;
    try {
      const result = await this.aiVisionService.generateJson<unknown>(
        prompt,
        images,
      );
      reply = result.data;
      tokens = result.usage ? result.usage.input + result.usage.output : 0;
    } catch (error) {
      this.logger.warn(
        `paper reading failed · exam ${String(exam._id)} · ${(error as Error).message}`,
      );
      return 0;
    }

    const results = parsePaperGradingReply(reply, question, ids);
    let settled = 0;

    for (const image of images) {
      const verdict = results.get(image.id);
      const row = rows[image.id - 1];
      if (!verdict) continue;

      const attempt = await this.attemptModel.findById(row.attempt);
      const answer = attempt?.answers.find(
        (item) => String(item.question) === row.question,
      );
      if (!attempt || !answer || answer.score !== null || answer.gradedBy)
        continue;

      answer.text = verdict.read;
      answer.confidence = verdict.confidence;
      answer.reason = verdict.reason;
      answer.source = GradeSource.AI;
      answer.gradedAt = now;
      if (verdict.unreadable) {
        answer.needsReview = true;
      } else {
        if (verdict.marks) {
          answer.rubric = question.rubric.map((point, index) => ({
            point: point._id,
            state: verdict.marks![index],
          }));
          answer.score = scoreFromRubric(question, answer.rubric);
        } else {
          answer.score =
            Math.round((verdict.fraction ?? 0) * question.score * 2) / 2;
        }
        answer.aiScore = answer.score;
        answer.needsReview = paperNeedsReview(script, verdict, Math.random());
      }

      await this.settleAttemptService.recompute(attempt, form, exam);
      settled += 1;
    }

    await this.examModel.updateOne(
      { _id: exam._id },
      {
        $inc: {
          'aiUsage.calls': 1,
          'aiUsage.answers': images.length,
          'aiUsage.estimatedTokens': tokens,
        },
        $set: { 'aiUsage.lastRunAt': now },
      },
    );
    return settled;
  }
}
