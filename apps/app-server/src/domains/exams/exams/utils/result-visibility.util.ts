import { AttemptStatus, ExamResultPolicy, ExamStatus } from '@academyos/enums';

export interface ResultExam {
  status: ExamStatus;
  closesAt?: Date | null;
  resultPolicy: ExamResultPolicy;
  resultsReleasedAt?: Date | null;
  releaseAt?: Date | null;
}

export const examClosed = (
  exam: Pick<ResultExam, 'status' | 'closesAt'>,
  now: Date,
): boolean =>
  exam.status === ExamStatus.CLOSED ||
  Boolean(exam.closesAt && exam.closesAt <= now);

export function resultsOpen(exam: ResultExam, now: Date): boolean {
  if (exam.resultPolicy === ExamResultPolicy.IMMEDIATE) return true;
  if (exam.resultsReleasedAt) return true;
  return (
    exam.resultPolicy === ExamResultPolicy.SCHEDULED &&
    Boolean(exam.releaseAt && exam.releaseAt <= now) &&
    examClosed(exam, now)
  );
}

export function canSeeResult(
  exam: ResultExam,
  attempt: { status: AttemptStatus } | null | undefined,
  now: Date,
): boolean {
  return attempt?.status === AttemptStatus.GRADED && resultsOpen(exam, now);
}
