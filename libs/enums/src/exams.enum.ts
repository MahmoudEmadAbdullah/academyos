export enum QuestionType {
  MCQ = 'mcq',
  TRUE_FALSE = 'true_false',
  ESSAY = 'essay',
}

export enum QuestionDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum ExamStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  CLOSED = 'closed',
}

export enum ExamKind {
  EXAM = 'exam',
  HOMEWORK = 'homework',
}

export enum AssessmentType {
  QUIZ = 'quiz',
  UNIT = 'unit',
  FINAL = 'final',
}

export enum ExamDelivery {
  ONLINE = 'online',
  PAPER = 'paper',
}

export enum ExamGradingMode {
  AUTO = 'auto',
  AI_REVIEW = 'ai_review',
  MANUAL = 'manual',
}

export enum ExamResultPolicy {
  IMMEDIATE = 'immediate',
  MANUAL = 'manual',
  SCHEDULED = 'scheduled',
}

export enum ExamReveal {
  SCORE = 'score',
  ANSWERS = 'answers',
}

export enum ExamAudience {
  ALL = 'all',
  COURSE = 'course',
  GROUP = 'group',
}

export enum AttemptStatus {
  IN_PROGRESS = 'in_progress',
  SUBMITTED = 'submitted',
  GRADED = 'graded',
}

export enum GradeSource {
  AUTO = 'auto',
  AI = 'ai',
  MANUAL = 'manual',
  VOID = 'void',
}

export enum RubricState {
  MET = 'met',
  PARTIAL = 'partial',
  MISSED = 'missed',
}

export enum VoidPolicy {
  FULL_MARKS = 'full_marks',
  DROP = 'drop',
}

export enum PracticeReason {
  MISTAKE = 'mistake',
  REVIEW = 'review',
  WEAK_TOPIC = 'weak_topic',
  NEW = 'new',
}

export enum PaperScanStatus {
  UPLOADED = 'uploaded',
  PROCESSING = 'processing',
  MATCHED = 'matched',
  REJECTED = 'rejected',
}

export enum PaperScanProblem {
  UNREADABLE = 'unreadable',
  MARKERS_NOT_FOUND = 'markers_not_found',
  CODE_NOT_READ = 'code_not_read',
  WRONG_EXAM = 'wrong_exam',
  REPLACED = 'replaced',
  FAILED = 'failed',
}

export enum PaperMarkStatus {
  OK = 'ok',
  BLANK = 'blank',
  MULTIPLE = 'multiple',
  UNCLEAR = 'unclear',
}

export enum ExamFollowUpReason {
  LOW = 'low',
  DROPPED = 'dropped',
}

export enum PaperStudentCodeIssue {
  UNCLEAR = 'UNCLEAR',
  INVALID = 'INVALID',
  NOT_ENROLLED = 'NOT_ENROLLED',
  ALREADY_READ = 'ALREADY_READ',
}

export enum PaperAnswerScript {
  AR = 'ar',
  EN = 'en',
  DIGITS = 'digits',
  MIXED = 'mixed',
}
