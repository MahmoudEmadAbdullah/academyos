import { canSeeResult } from '../../exams/utils/result-visibility.util';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  Lesson,
  LessonDocument,
} from 'src/domains/courses/courses/schemas/lesson.schema';
import { CompleteLessonService } from 'src/domains/courses/progress/services/complete-lesson.service';
import { ExamEvents } from 'src/domains/events/events/emitters';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { ExamFormDocument } from '../../exams/schemas/exam-form.schema';
import { ExamAttemptDocument } from '../schemas/exam-attempt.schema';
import {
  emptyAnswer,
  gradeByCode,
  tallyAttempt,
} from '../utils/score-attempt.util';
import { AttemptStatus, ExamKind } from '@academyos/enums';

@Injectable()
export class SettleAttemptService {
  private readonly logger = new Logger(SettleAttemptService.name);

  constructor(
    private readonly examEvents: ExamEvents,
    private readonly completeLessonService: CompleteLessonService,
    @InjectModel(Lesson.name)
    private readonly lessonModel: Model<LessonDocument>,
  ) {}

  async submit(
    attempt: ExamAttemptDocument,
    form: ExamFormDocument,
    exam: ExamDocument,
    now = new Date(),
  ): Promise<void> {
    if (attempt.status !== AttemptStatus.IN_PROGRESS) return;

    const answerOf = new Map(
      attempt.answers.map((answer) => [String(answer.question), answer]),
    );
    attempt.answers = form.questions.map((question) => {
      const answer =
        answerOf.get(String(question._id)) ?? emptyAnswer(question);
      gradeByCode(question, answer, now);
      return answer;
    });

    attempt.submittedAt = now > attempt.dueAt ? attempt.dueAt : now;
    attempt.status = AttemptStatus.SUBMITTED;

    this.examEvents.submitted({
      platform: attempt.platform,
      exam: attempt.exam,
      platformAccount: attempt.platformAccount,
    });
    await this.recompute(attempt, form, exam);
    if (exam.kind === ExamKind.HOMEWORK && exam.lesson)
      await this.completeHomeworkLesson(attempt, exam);
  }

  private async completeHomeworkLesson(
    attempt: ExamAttemptDocument,
    exam: ExamDocument,
  ): Promise<void> {
    try {
      const lesson = await this.lessonModel.findOne({
        _id: exam.lesson,
        platform: exam.platform,
        deleted: false,
      });
      if (!lesson || String(lesson.homework) !== String(exam._id)) return;
      await this.completeLessonService.byHomework(
        String(attempt.platform),
        String(attempt.platformAccount),
        lesson,
      );
    } catch (error) {
      this.logger.error(
        `homework lesson completion failed · ${String(attempt._id)} · ${(error as Error).message}`,
      );
    }
  }

  async recompute(
    attempt: ExamAttemptDocument,
    form: ExamFormDocument,
    exam: ExamDocument,
    note: { reason: string; by: string | null } | null = null,
  ): Promise<void> {
    if (attempt.status === AttemptStatus.IN_PROGRESS) return;

    const tally = tallyAttempt(
      form.questions,
      attempt.answers,
      exam.voided ?? [],
    );
    const wasGraded = attempt.status === AttemptStatus.GRADED;
    const now = new Date();
    if (canSeeResult(exam, attempt, now) && tally.score !== attempt.score) {
      attempt.corrections = [
        ...(attempt.corrections ?? []),
        {
          at: now,
          from: attempt.score,
          to: tally.score,
          reason: note?.reason ?? 'إعادة تصحيح',
          by: note?.by ? new Types.ObjectId(note.by) : null,
        },
      ];
      attempt.markModified('corrections');
    }

    attempt.score = tally.score;
    attempt.maxScore = tally.maxScore;
    attempt.status = tally.pending
      ? AttemptStatus.SUBMITTED
      : AttemptStatus.GRADED;
    attempt.markModified('answers');
    await attempt.save();

    if (!wasGraded && attempt.status === AttemptStatus.GRADED) {
      this.examEvents.graded({
        platform: attempt.platform,
        exam: attempt.exam,
        platformAccount: attempt.platformAccount,
        score: tally.score,
        maxScore: tally.maxScore,
      });
    }
  }
}
