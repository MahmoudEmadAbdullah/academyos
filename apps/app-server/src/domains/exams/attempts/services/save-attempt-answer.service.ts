import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ESSAY_ANSWER_MAX, EXAM_SUBMIT_GRACE_MS } from 'src/shared/constants';
import { emptyAnswer } from '../utils/score-attempt.util';
import {
  FindStudentAttemptService,
  StudentAttemptContext,
} from './find-student-attempt.service';
import { AttemptStatus, QuestionType } from '@academyos/enums';

export interface AnswerInput {
  question: string;
  option?: string | null;
  boolean?: boolean | null;
  text?: string | null;
}

@Injectable()
export class SaveAttemptAnswerService {
  constructor(
    private readonly findStudentAttemptService: FindStudentAttemptService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    examId: string,
    input: AnswerInput,
  ): Promise<StudentAttemptContext> {
    const context = await this.findStudentAttemptService.execute(
      platformId,
      platformAccountId,
      examId,
    );
    const { attempt, form } = context;

    if (!attempt || !form)
      throw new BadRequestException('يُرجى بدء الامتحان أولًا');
    if (attempt.status !== AttemptStatus.IN_PROGRESS)
      throw new BadRequestException('تم تسليم الامتحان من قبل');
    if (Date.now() > attempt.dueAt.getTime() + EXAM_SUBMIT_GRACE_MS)
      throw new BadRequestException('انتهى وقت الامتحان');

    const question = form.questions.find(
      (item) => String(item._id) === input.question,
    );
    if (!question) throw new NotFoundException('السؤال غير موجود في نموذجك');

    let answer = attempt.answers.find(
      (item) => String(item.question) === input.question,
    );
    if (!answer) {
      attempt.answers.push(emptyAnswer(question));
      answer = attempt.answers[attempt.answers.length - 1];
    }

    answer.option = null;
    answer.boolean = null;
    answer.text = null;

    if (question.type === QuestionType.MCQ && input.option) {
      if (
        !question.options.some((option) => String(option._id) === input.option)
      ) {
        throw new BadRequestException('الاختيار ليس من اختيارات هذا السؤال');
      }
      answer.option = new Types.ObjectId(input.option);
    }
    if (
      question.type === QuestionType.TRUE_FALSE &&
      typeof input.boolean === 'boolean'
    )
      answer.boolean = input.boolean;
    if (question.type === QuestionType.ESSAY && input.text?.trim()) {
      answer.text = input.text.slice(0, ESSAY_ANSWER_MAX);
    }

    answer.answeredAt = new Date();
    attempt.markModified('answers');
    await attempt.save();

    return context;
  }

  async blur(
    platformId: string,
    platformAccountId: string,
    examId: string,
  ): Promise<void> {
    const { attempt } = await this.findStudentAttemptService.execute(
      platformId,
      platformAccountId,
      examId,
    );
    if (!attempt || attempt.status !== AttemptStatus.IN_PROGRESS) return;

    attempt.blurCount += 1;
    await attempt.save();
  }
}
