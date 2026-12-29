import { createHash } from 'crypto';
import { ESSAY_ANSWER_MIN } from 'src/shared/constants';
import { VoidedQuestion } from '../../exams/schemas/exam.schema';
import { FormQuestion } from '../../exams/schemas/exam-form.schema';
import { textKeyOf } from '../../question-banks/utils/normalize-question.util';
import { AttemptAnswer } from '../schemas/exam-attempt.schema';
import { RUBRIC_STATE_WEIGHT } from '@academyos/constants';
import { GradeSource, QuestionType, RubricState, VoidPolicy } from '@academyos/enums';

export const answerHash = (text: string): string =>
  createHash('sha1').update(textKeyOf(text)).digest('hex');

export const emptyAnswer = (question: FormQuestion): AttemptAnswer => ({
  question: question._id,
  option: null,
  boolean: null,
  text: null,
  textHash: null,
  score: null,
  source: null,
  needsReview: false,
  reason: null,
  confidence: null,
  rubric: [],
  aiScore: null,
  gradedBy: null,
  gradedAt: null,
  answeredAt: null,
  crop: null,
  mark: null,
  aiTriedAt: null,
});

export function gradeByCode(
  question: FormQuestion,
  answer: AttemptAnswer,
  now: Date,
): void {
  const settle = (score: number) => {
    answer.score = score;
    answer.source = GradeSource.AUTO;
    answer.needsReview = false;
    answer.gradedAt = now;
  };

  if (question.type === QuestionType.MCQ) {
    return settle(
      answer.option && String(answer.option) === String(question.correctOption)
        ? question.score
        : 0,
    );
  }
  if (question.type === QuestionType.TRUE_FALSE) {
    return settle(
      answer.boolean !== null && answer.boolean === question.correctBoolean
        ? question.score
        : 0,
    );
  }

  const text = answer.text?.trim() ?? '';
  if (text.length < ESSAY_ANSWER_MIN) return settle(0);
  answer.textHash = answerHash(text);
}

export function scoreFromRubric(
  question: FormQuestion,
  marks: Array<{ point: unknown; state: RubricState }>,
): number {
  const stateOf = new Map(
    marks.map((mark) => [String(mark.point), mark.state]),
  );
  const total = question.rubric.reduce(
    (sum, point) =>
      sum +
      point.score *
        (RUBRIC_STATE_WEIGHT[
          stateOf.get(String(point._id)) ?? RubricState.MISSED
        ] ?? 0),
    0,
  );
  return Math.round(total * 100) / 100;
}

export interface AttemptTally {
  score: number;
  maxScore: number;
  pending: boolean;
}

export function tallyAttempt(
  questions: FormQuestion[],
  answers: AttemptAnswer[],
  voided: VoidedQuestion[],
): AttemptTally {
  const answerOf = new Map(
    answers.map((answer) => [String(answer.question), answer]),
  );
  const voidOf = new Map(
    voided.map((item) => [String(item.question), item.policy]),
  );

  let score = 0;
  let maxScore = 0;
  let pending = false;

  for (const question of questions) {
    const policy = voidOf.get(String(question.source));
    if (policy === VoidPolicy.DROP) continue;

    maxScore += question.score;
    if (policy === VoidPolicy.FULL_MARKS) {
      score += question.score;
      continue;
    }

    const answer = answerOf.get(String(question._id));
    if (!answer || answer.score === null || answer.needsReview) pending = true;
    score += answer?.score ?? 0;
  }

  return {
    score: Math.round(score * 100) / 100,
    maxScore: Math.round(maxScore * 100) / 100,
    pending,
  };
}
