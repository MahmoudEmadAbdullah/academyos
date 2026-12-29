import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { SettleAttemptService } from '../../attempts/services/settle-attempt.service';
import { FindExamService } from '../../exams/services/find-exam.service';
import { GradeSource } from '@academyos/enums';

@Injectable()
export class ApproveAiGradesService {
  constructor(
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly findExamService: FindExamService,
    private readonly settleAttemptService: SettleAttemptService,
  ) {}

  async execute(
    platformId: string,
    examId: string,
    userId: string,
    source?: string | null,
  ): Promise<number> {
    const exam = await this.findExamService.execute(platformId, examId);
    const forms = await this.findExamService.forms(exam);
    const formOf = new Map(forms.map((form) => [String(form._id), form]));

    const only = source
      ? new Set(
          forms.flatMap((form) =>
            form.questions
              .filter((q) => String(q.source) === source)
              .map((q) => String(q._id)),
          ),
        )
      : null;

    const attempts = await this.attemptModel.find({
      exam: exam._id,
      'answers.needsReview': true,
    });
    let approved = 0;

    for (const attempt of attempts) {
      const form = formOf.get(String(attempt.form));
      if (!form) continue;

      let touched = false;
      for (const answer of attempt.answers) {
        if (
          !answer.needsReview ||
          answer.score === null ||
          answer.source !== GradeSource.AI
        )
          continue;
        if (only && !only.has(String(answer.question))) continue;

        answer.needsReview = false;
        answer.gradedBy = new Types.ObjectId(userId);
        approved += 1;
        touched = true;
      }
      if (touched)
        await this.settleAttemptService.recompute(attempt, form, exam);
    }

    return approved;
  }
}
