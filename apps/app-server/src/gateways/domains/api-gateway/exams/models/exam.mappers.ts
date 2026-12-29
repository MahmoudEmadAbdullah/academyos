import { blueprintBanks } from 'src/domains/exams/exams/utils/blueprint.util';
import {
  canSeeResult,
  resultsOpen,
} from 'src/domains/exams/exams/utils/result-visibility.util';
import {
  AttemptAnswer,
  ExamAttemptDocument,
} from 'src/domains/exams/attempts/schemas/exam-attempt.schema';
import { StudentAttemptContext } from 'src/domains/exams/attempts/services';
import { ExamDocument } from 'src/domains/exams/exams/schemas/exam.schema';
import { ExamFormDocument } from 'src/domains/exams/exams/schemas/exam-form.schema';
import { ExamCounts } from 'src/domains/exams/exams/services';
import { QuestionContent } from 'src/domains/exams/question-banks/schemas/question.schema';
import {
  ApiAttemptRow,
  ApiExam,
  ApiExamForm,
  ApiGradedAnswer,
  ApiQuestion,
  ApiStoreExam,
  ApiStoreExamQuestion,
} from './exam.models';
import {
  AttemptStatus,
  ExamDelivery,
  ExamKind,
  ExamReveal,
  ExamStatus,
  PaperAnswerScript,
  VoidPolicy,
} from '@academyos/enums';

type QuestionLike = QuestionContent & { _id: unknown; source?: unknown };

export const toApiQuestion = (question: QuestionLike): ApiQuestion => ({
  _id: String(question._id),
  source: question.source ? String(question.source) : null,
  type: question.type,
  difficulty: question.difficulty,
  score: question.score,
  text: question.text,
  options: (question.options ?? []).map((option) => ({
    _id: String(option._id),
    text: option.text,
  })),
  correctOption: question.correctOption ? String(question.correctOption) : null,
  correctBoolean: question.correctBoolean ?? null,
  modelAnswer: question.modelAnswer ?? null,
  rubric: (question.rubric ?? []).map((point) => ({
    _id: String(point._id),
    text: point.text,
    score: point.score,
  })),
  explanation: question.explanation ?? null,
  tags: question.tags ?? [],
});

export const EMPTY_COUNTS: ExamCounts = {
  forms: 0,
  questions: 0,
  totalScore: 0,
  started: 0,
  submitted: 0,
  graded: 0,
  toReview: 0,
};

export const toApiExam = (
  exam: ExamDocument,
  counts: ExamCounts = EMPTY_COUNTS,
): ApiExam => ({
  _id: String(exam._id),
  title: exam.title,
  instructions: exam.instructions ?? null,
  status: exam.status,
  delivery: exam.delivery ?? ExamDelivery.ONLINE,
  kind: exam.kind ?? ExamKind.EXAM,
  lesson: exam.lesson ? String(exam.lesson) : null,
  lessons: (exam.lessons ?? []).map(String),
  assessment: exam.assessment ?? null,
  paperEssayLines: exam.paper?.essayLines ?? null,
  paperAnswerScript: exam.paper?.answerScript ?? PaperAnswerScript.AR,
  paperAiReading: Boolean(exam.paper?.aiReading),
  audience: exam.audience,
  course: exam.course ? String(exam.course) : null,
  group: exam.group ? String(exam.group) : null,
  blueprint: {
    bank: blueprintBanks(exam.blueprint)[0]
      ? String(blueprintBanks(exam.blueprint)[0])
      : null,
    banks: blueprintBanks(exam.blueprint).map(String),
    forms: exam.blueprint?.forms ?? 1,
    slots: (exam.blueprint?.slots ?? []).map((slot) => ({
      type: slot.type,
      difficulty: slot.difficulty ?? null,
      bank: slot.bank ? String(slot.bank) : null,
      count: slot.count,
    })),
    tags: exam.blueprint?.tags ?? [],
  },
  opensAt: exam.opensAt ?? null,
  closesAt: exam.closesAt ?? null,
  durationMin: exam.durationMin ?? null,
  shuffleQuestions: exam.shuffleQuestions,
  shuffleOptions: exam.shuffleOptions,
  gradingMode: exam.gradingMode,
  resultPolicy: exam.resultPolicy,
  reveal: exam.reveal,
  resultsReleasedAt: exam.resultsReleasedAt ?? null,
  releaseAt: exam.releaseAt ?? null,
  resultsOpen: resultsOpen(exam, new Date()),
  resultsWithdrawals: (exam.resultsWithdrawals ?? []).map((row) => ({
    at: row.at,
    reason: row.reason,
  })),
  voided: (exam.voided ?? []).map((item) => ({
    question: String(item.question),
    policy: item.policy,
  })),
  aiUsage: {
    calls: exam.aiUsage?.calls ?? 0,
    answers: exam.aiUsage?.answers ?? 0,
    skipped: exam.aiUsage?.skipped ?? 0,
    estimatedTokens: exam.aiUsage?.estimatedTokens ?? 0,
    lastRunAt: exam.aiUsage?.lastRunAt ?? null,
  },
  counts,
  createdAt: exam.createdAt,
});

export const toApiExamForm = (form: ExamFormDocument): ApiExamForm => ({
  _id: String(form._id),
  index: form.index,
  totalScore: form.questions.reduce((sum, question) => sum + question.score, 0),
  questions: form.questions.map(toApiQuestion),
});

export const toApiGradedAnswer = (
  answer: AttemptAnswer,
  crops?: Map<string, string>,
): ApiGradedAnswer => ({
  question: String(answer.question),
  option: answer.option ? String(answer.option) : null,
  boolean: answer.boolean ?? null,
  text: answer.text ?? null,
  score: answer.score ?? null,
  aiScore: answer.aiScore ?? null,
  source: answer.source ?? null,
  needsReview: Boolean(answer.needsReview),
  reason: answer.reason ?? null,
  confidence: answer.confidence ?? null,
  rubric: (answer.rubric ?? []).map((mark) => ({
    point: String(mark.point),
    state: mark.state,
  })),
  mark: answer.mark ?? null,
  cropUrl: (answer.crop && crops?.get(answer.crop)) || null,
});

export const toApiAttemptRow = (
  attempt: ExamAttemptDocument,
  formIndex: number,
  name: string | null,
): ApiAttemptRow => ({
  _id: String(attempt._id),
  platformAccount: String(attempt.platformAccount),
  name,
  formIndex,
  status: attempt.status,
  score: attempt.score,
  maxScore: attempt.maxScore,
  startedAt: attempt.startedAt,
  submittedAt: attempt.submittedAt ?? null,
  blurCount: attempt.blurCount ?? 0,
  corrections: (attempt.corrections ?? []).map((row) => ({
    at: row.at,
    from: row.from,
    to: row.to,
    reason: row.reason,
  })),
  toReview:
    attempt.status === AttemptStatus.SUBMITTED
      ? (attempt.answers ?? []).filter(
          (answer) => answer.score === null || answer.needsReview,
        ).length
      : 0,
});

export const revealedCropKeys = (
  { exam, attempt }: StudentAttemptContext,
  now = new Date(),
): string[] => {
  if (exam.delivery !== ExamDelivery.PAPER || !attempt) return [];
  const store = toStoreExam({ exam, attempt, form: null }, now);
  return store.answersRevealed
    ? (attempt.answers ?? [])
        .map((answer) => answer.crop)
        .filter((key): key is string => Boolean(key))
    : [];
};

export function toStoreExam(
  { exam, attempt, form }: StudentAttemptContext,
  now = new Date(),
  crops?: Map<string, string>,
): ApiStoreExam {
  const closed =
    exam.status === ExamStatus.CLOSED ||
    Boolean(exam.closesAt && exam.closesAt <= now);

  const resultVisible = canSeeResult(exam, attempt, now);
  const answersRevealed = Boolean(
    resultVisible && closed && exam.reveal === ExamReveal.ANSWERS,
  );
  const taking = attempt?.status === AttemptStatus.IN_PROGRESS;

  const questions: ApiStoreExamQuestion[] = [];

  if (attempt && form && (taking || answersRevealed)) {
    const questionOf = new Map(
      form.questions.map((question) => [String(question._id), question]),
    );
    const answerOf = new Map(
      (attempt.answers ?? []).map((answer) => [
        String(answer.question),
        answer,
      ]),
    );
    const voidOf = new Map(
      (exam.voided ?? []).map((item) => [String(item.question), item.policy]),
    );

    for (const id of attempt.order.map(String)) {
      const question = questionOf.get(id);
      if (!question) continue;

      const answer = answerOf.get(id);
      const policy = voidOf.get(String(question.source));
      const optionOf = new Map(
        question.options.map((option) => [String(option._id), option]),
      );
      const order =
        attempt.optionOrder?.[id] ??
        question.options.map((option) => String(option._id));

      questions.push({
        _id: id,
        type: question.type,
        text: question.text,
        score: question.score,
        options: order
          .filter((key) => optionOf.has(key))
          .map((key) => ({ _id: key, text: optionOf.get(key)!.text })),
        answerOption: answer?.option ? String(answer.option) : null,
        answerBoolean: answer?.boolean ?? null,
        answerText: answer?.text ?? null,
        answerCropUrl: (answer?.crop && crops?.get(answer.crop)) || null,
        voided: Boolean(policy),
        earned: answersRevealed
          ? policy === VoidPolicy.FULL_MARKS
            ? question.score
            : (answer?.score ?? 0)
          : null,
        correctOption:
          answersRevealed && question.correctOption
            ? String(question.correctOption)
            : null,
        correctBoolean: answersRevealed
          ? (question.correctBoolean ?? null)
          : null,
        modelAnswer: answersRevealed ? (question.modelAnswer ?? null) : null,
        explanation: answersRevealed ? (question.explanation ?? null) : null,
        reason: answersRevealed ? (answer?.reason ?? null) : null,
      });
    }
  }

  return {
    _id: String(exam._id),
    title: exam.title,
    instructions: exam.instructions ?? null,
    opensAt: exam.opensAt ?? null,
    closesAt: exam.closesAt ?? null,
    durationMin: exam.durationMin ?? null,
    paper: exam.delivery === ExamDelivery.PAPER,
    kind: exam.kind ?? ExamKind.EXAM,
    lesson: exam.lesson ? String(exam.lesson) : null,
    closed,
    now,
    attempt: attempt
      ? {
          status: attempt.status,
          startedAt: attempt.startedAt,
          dueAt: attempt.dueAt,
          submittedAt: attempt.submittedAt ?? null,
        }
      : null,
    result:
      resultVisible && attempt
        ? { score: attempt.score, maxScore: attempt.maxScore }
        : null,
    answersRevealed,
    questions,
  };
}
