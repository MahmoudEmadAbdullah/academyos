import type { AttemptStatus, EnumKey, ExamKind, QuestionType } from '@academyos/enums';

export type ExamQuestionType = EnumKey<typeof QuestionType>;
export type ExamAttemptStatus = EnumKey<typeof AttemptStatus>;

export interface StoreExamQuestion {
  _id: string;
  type: ExamQuestionType;
  text: string;
  score: number;
  options: { _id: string; text: string }[];
  answerOption: string | null;
  answerBoolean: boolean | null;
  answerText: string | null;
  answerCropUrl: string | null;
  earned: number | null;
  voided: boolean;
  correctOption: string | null;
  correctBoolean: boolean | null;
  modelAnswer: string | null;
  explanation: string | null;
  reason: string | null;
}

export interface StoreExam {
  _id: string;
  title: string;
  instructions: string | null;
  opensAt: string | null;
  closesAt: string | null;
  durationMin: number | null;
  paper: boolean;
  kind: EnumKey<typeof ExamKind>;
  lesson: string | null;
  closed: boolean;
  now: string;
  attempt: { status: ExamAttemptStatus; startedAt: string; dueAt: string; submittedAt: string | null } | null;
  result: { score: number; maxScore: number } | null;
  answersRevealed: boolean;
  questions: StoreExamQuestion[];
}

export const ESSAY_MAX = 2000;

export type ExamPhase = 'UPCOMING' | 'OPEN' | 'TAKING' | 'WAITING' | 'RESULT' | 'MISSED' | 'PAPER';

export function examPhase(exam: StoreExam): ExamPhase {
  if (exam.attempt?.status === 'IN_PROGRESS') return 'TAKING';
  if (exam.attempt) return exam.result ? 'RESULT' : 'WAITING';
  if (exam.paper) return exam.closed ? 'MISSED' : 'PAPER';
  if (exam.closed) return 'MISSED';
  return exam.opensAt && new Date(exam.opensAt) > new Date(exam.now) ? 'UPCOMING' : 'OPEN';
}
