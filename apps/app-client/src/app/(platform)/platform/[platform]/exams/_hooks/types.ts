import type { PageInfo } from "@academyos/frontend-shared/components/custom/data-pager";
import type {
  AttemptStatus as AttemptStatusEnum,
  EnumKey,
  ExamAudience as ExamAudienceEnum,
  ExamDelivery as ExamDeliveryEnum,
  ExamGradingMode,
  ExamKind,
  ExamResultPolicy,
  ExamReveal,
  ExamStatus as ExamStatusEnum,
  GradeSource,
  PaperAnswerScript as PaperAnswerScriptEnum,
  PaperMarkStatus,
  RubricState as RubricStateEnum,
  VoidPolicy as VoidPolicyEnum,
} from "@academyos/enums";

export const QUESTION_TYPES = ["MCQ", "TRUE_FALSE", "ESSAY"] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type RubricState = EnumKey<typeof RubricStateEnum>;
export type VoidPolicy = EnumKey<typeof VoidPolicyEnum>;
export type ExamStatus = EnumKey<typeof ExamStatusEnum>;
export type AttemptStatus = EnumKey<typeof AttemptStatusEnum>;
export type GradingMode = EnumKey<typeof ExamGradingMode>;
export type ExamAudience = EnumKey<typeof ExamAudienceEnum>;

export type SlotCount = { type: QuestionType; difficulty: Difficulty; count: number };
export type BlueprintSlot = { type: QuestionType; difficulty: Difficulty | null; bank: string | null; count: number };

export const ASSESSMENT_TYPES = ["QUIZ", "UNIT", "FINAL"] as const;
export type AssessmentType = (typeof ASSESSMENT_TYPES)[number];
export type AssessmentKind = "HOMEWORK" | AssessmentType;

export type BankFolder = {
  _id: string;
  name: string;
  description: string | null;
  course: string | null;
  courseTitle: string | null;
  banks: number;
  questions: number;
  lessonsCovered: number;
  lessonsTotal: number;
  practice: number;
  updatedAt: string | null;
};

export type QuestionBank = {
  _id: string;
  name: string;
  description: string | null;
  questions: number;
  slots: SlotCount[];
  practiceEnabled: boolean;
  practiceCourse: string | null;
  course: string | null;
  folder: string | null;
  lessons: string[];
  createdAt: string | null;
};

export type Question = {
  _id: string;
  source: string | null;
  type: QuestionType;
  difficulty: Difficulty;
  score: number;
  text: string;
  options: { _id: string; text: string }[];
  correctOption: string | null;
  correctBoolean: boolean | null;
  modelAnswer: string | null;
  rubric: { _id: string; text: string; score: number }[];
  explanation: string | null;
  tags: string[];
};

export type Exam = {
  _id: string;
  title: string;
  instructions: string | null;
  status: ExamStatus;
  delivery: ExamDelivery;
  kind: EnumKey<typeof ExamKind>;
  lesson: string | null;
  lessons: string[];
  assessment: AssessmentType | null;
  paperEssayLines: number | null;
  paperAnswerScript: PaperAnswerScript;
  paperAiReading: boolean;
  audience: ExamAudience;
  course: string | null;
  group: string | null;
  blueprint: { bank: string | null; banks: string[]; forms: number; slots: BlueprintSlot[]; tags: string[] };
  opensAt: string | null;
  closesAt: string | null;
  durationMin: number | null;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  gradingMode: GradingMode;
  resultPolicy: EnumKey<typeof ExamResultPolicy>;
  releaseAt?: string | null;
  resultsOpen?: boolean;
  resultsWithdrawals?: { at: string; reason: string }[];
  reveal: EnumKey<typeof ExamReveal>;
  resultsReleasedAt: string | null;
  voided: { question: string; policy: VoidPolicy }[];
  aiUsage: { calls: number; answers: number; skipped: number; estimatedTokens: number; lastRunAt: string | null };
  counts: {
    forms: number;
    questions: number;
    totalScore: number;
    started: number;
    submitted: number;
    graded: number;
    toReview: number;
  };
  createdAt: string | null;
};

export type ExamForm = { _id: string; index: number; totalScore: number; questions: Question[] };

export type AttemptRow = {
  _id: string;
  platformAccount: string;
  name: string | null;
  formIndex: number;
  status: AttemptStatus;
  score: number;
  maxScore: number;
  startedAt: string;
  submittedAt: string | null;
  blurCount: number;
  toReview: number;
};

export type GradedAnswer = {
  question: string;
  option: string | null;
  boolean: boolean | null;
  text: string | null;
  score: number | null;
  aiScore: number | null;
  source: EnumKey<typeof GradeSource> | null;
  needsReview: boolean;
  reason: string | null;
  confidence: number | null;
  rubric: { point: string; state: RubricState }[];
  mark: PaperMark | null;
  cropUrl: string | null;
};

export type ExamDelivery = EnumKey<typeof ExamDeliveryEnum>;
export type PaperMark = EnumKey<typeof PaperMarkStatus>;
export type PaperAnswerScript = EnumKey<typeof PaperAnswerScriptEnum>;
export const PAPER_SCRIPTS: PaperAnswerScript[] = ["AR", "EN", "DIGITS", "MIXED"];

export type Paged<T> = { data: T[]; pagination: PageInfo };

export const formLetter = (index: number, locale: string): string =>
  (locale.startsWith("ar") ? "أبجدهوزحطي" : "ABCDEFGHIJ")[index] ?? String(index + 1);

export type ExamPhase = "DRAFT" | "SCHEDULED" | "OPEN" | "CLOSED";

export const examPhase = (exam: Pick<Exam, "status" | "opensAt" | "closesAt">, now: number): ExamPhase => {
  if (exam.status === "DRAFT") return "DRAFT";
  if (exam.status === "CLOSED" || (exam.closesAt && new Date(exam.closesAt).getTime() <= now)) return "CLOSED";
  return exam.opensAt && new Date(exam.opensAt).getTime() > now ? "SCHEDULED" : "OPEN";
};
