import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AI_GRADING_BATCH, AI_GRADING_MONTHLY_CAP } from 'src/shared/constants';
import { QUEUES } from 'src/infra/rabbit-mq/queues.constants';
import { RabbitMqService } from 'src/infra/rabbit-mq/rabbit-mq.service';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import { GradeEssaysMessage } from '../dto/grade-essays.message';
import { AttemptStatus, ExamGradingMode, QuestionType } from '@academyos/enums';

export interface AiGradingPlan {
  pending: number;
  unique: number;
  calls: number;
  remaining: number;
  overCap: number;
}

interface PendingGroup {
  _id: { form: Types.ObjectId; question: Types.ObjectId; hash: string };
  text: string;
  count: number;
}

@Injectable()
export class RunExamAiGradingService {
  private readonly logger = new Logger(RunExamAiGradingService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    private readonly rabbitMqService: RabbitMqService,
  ) {}

  async execute(
    exam: ExamDocument,
    options: { dryRun?: boolean } = {},
  ): Promise<AiGradingPlan> {
    const empty: AiGradingPlan = {
      pending: 0,
      unique: 0,
      calls: 0,
      remaining: 0,
      overCap: 0,
    };
    if (exam.gradingMode === ExamGradingMode.MANUAL) return empty;

    const forms = await this.formModel
      .find({ exam: exam._id })
      .select('questions._id questions.type');
    const essays = forms.flatMap((form) =>
      form.questions
        .filter((question) => question.type === QuestionType.ESSAY)
        .map((question) => question._id),
    );
    if (!essays.length) return empty;

    const groups = await this.attemptModel.aggregate<PendingGroup>([
      {
        $match: { exam: exam._id, status: { $ne: AttemptStatus.IN_PROGRESS } },
      },
      { $unwind: '$answers' },
      {
        $match: {
          'answers.question': { $in: essays },
          'answers.score': null,
          'answers.textHash': { $type: 'string' },
        },
      },
      {
        $group: {
          _id: {
            form: '$form',
            question: '$answers.question',
            hash: '$answers.textHash',
          },
          text: { $first: '$answers.text' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.form': 1, '_id.question': 1, '_id.hash': 1 } },
    ]);

    const remaining = Math.max(
      0,
      AI_GRADING_MONTHLY_CAP - (await this.usedThisMonth(exam.platform)),
    );
    const allowed = groups.slice(0, remaining);

    const batches = new Map<string, GradeEssaysMessage>();
    const messages: GradeEssaysMessage[] = [];
    for (const group of allowed) {
      const key = `${String(group._id.form)}:${String(group._id.question)}`;
      let batch = batches.get(key);
      if (!batch || batch.items.length >= AI_GRADING_BATCH) {
        batch = {
          exam: String(exam._id),
          form: String(group._id.form),
          question: String(group._id.question),
          items: [],
        };
        batches.set(key, batch);
        messages.push(batch);
      }
      batch.items.push({ hash: group._id.hash, text: group.text });
    }

    const plan: AiGradingPlan = {
      pending: groups.reduce((sum, group) => sum + group.count, 0),
      unique: groups.length,
      calls: messages.length,
      remaining,
      overCap: groups.length - allowed.length,
    };
    if (options.dryRun || !messages.length) return plan;

    for (const message of messages) {
      await this.rabbitMqService.pushToQueue(
        QUEUES.EXAM_GRADE_ESSAYS,
        message,
        { useDLQ: true },
      );
    }
    this.logger.log(
      `exam ${String(exam._id)} · ${plan.unique} essay answers queued in ${plan.calls} calls`,
    );

    return plan;
  }

  private async usedThisMonth(platform: Types.ObjectId): Promise<number> {
    const now = new Date();
    const [row] = await this.examModel.aggregate<{ answers: number }>([
      {
        $match: {
          platform,
          'aiUsage.lastRunAt': {
            $gte: new Date(
              Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
            ),
          },
        },
      },
      { $group: { _id: null, answers: { $sum: '$aiUsage.answers' } } },
    ]);
    return row?.answers ?? 0;
  }
}
