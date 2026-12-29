import { canSeeResult, ResultExam } from 'src/domains/exams/exams/utils/result-visibility.util';
import { AttemptStatus, AttendanceStatus, ExamKind } from '@academyos/enums';

export interface ReportWindow {
  from: Date;
  to: Date;
}

export interface ReportRecord {
  title: string;
  startsAt: Date;
  closedAt: Date | null;
  status: AttendanceStatus;
  lateMinutes: number;
  edits: { at: Date; from: AttendanceStatus | null; to: AttendanceStatus }[];
}

export interface ReportLesson {
  title: string;
  course: string;
  completedAt: Date | null;
}

export interface ReportExam extends ResultExam {
  title: string;
  kind?: ExamKind | null;
  closesAt?: Date | null;
}

export interface ReportAttempt {
  status: AttemptStatus;
  score: number;
  maxScore: number;
  submittedAt: Date | null;
  updatedAt?: Date | null;
  corrections: { at: Date; from: number; to: number }[];
}

export interface ReportAssessment {
  exam: ReportExam;
  attempt: ReportAttempt | null;
}

export interface GuardianChildReport {
  attendance: { title: string; startsAt: Date; status: AttendanceStatus; lateMinutes: number }[];
  lessons: { title: string; course: string }[];
  results: { title: string; homework: boolean; score: number; maxScore: number }[];
  submitted: { title: string; homework: boolean }[];
  missed: { title: string; homework: boolean }[];
  due: { title: string; homework: boolean; closesAt: Date }[];
  updates: (
    | { kind: 'attendance'; title: string; date: Date; from: AttendanceStatus | null; to: AttendanceStatus }
    | { kind: 'grade'; title: string; from: number; to: number; maxScore: number }
  )[];
}

const inWindow = (at: Date | null | undefined, window: ReportWindow): boolean => Boolean(at && at >= window.from && at < window.to);

const opensAt = (exam: ResultExam): Date | null => exam.resultsReleasedAt ?? exam.releaseAt ?? null;

export function buildGuardianReport(
  input: { records: ReportRecord[]; lessons: ReportLesson[]; assessments: ReportAssessment[] },
  window: ReportWindow,
  dueHours: number,
): GuardianChildReport {
  const report: GuardianChildReport = { attendance: [], lessons: [], results: [], submitted: [], missed: [], due: [], updates: [] };

  for (const record of input.records) {
    if (!record.closedAt) continue;
    if (inWindow(record.closedAt, window)) {
      report.attendance.push({ title: record.title, startsAt: record.startsAt, status: record.status, lateMinutes: record.lateMinutes });
    } else if (record.closedAt < window.from) {
      const edits = record.edits.filter((edit) => inWindow(edit.at, window));
      if (edits.length && edits[0].from !== record.status) {
        report.updates.push({ kind: 'attendance', title: record.title, date: record.startsAt, from: edits[0].from, to: record.status });
      }
    }
  }
  report.attendance.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

  for (const lesson of input.lessons) {
    if (inWindow(lesson.completedAt, window)) report.lessons.push({ title: lesson.title, course: lesson.course });
  }

  const dueBy = new Date(window.to.getTime() + dueHours * 3_600_000);
  for (const { exam, attempt } of input.assessments) {
    const homework = exam.kind === ExamKind.HOMEWORK;
    const row = { title: exam.title, homework };
    const submitted = Boolean(attempt?.submittedAt);

    if (attempt && canSeeResult(exam, attempt, window.to)) {
      const corrected = attempt.corrections.filter((item) => inWindow(item.at, window));
      const openedAt = opensAt(exam);
      const appeared =
        corrected.length === 0 &&
        (openedAt ? inWindow(openedAt, window) || (openedAt < window.from && inWindow(attempt.updatedAt, window)) : inWindow(attempt.updatedAt, window));
      if (appeared) {
        report.results.push({ ...row, score: attempt.score, maxScore: attempt.maxScore });
        continue;
      }
      if (corrected.length) {
        report.updates.push({ kind: 'grade', title: exam.title, from: corrected[0].from, to: attempt.score, maxScore: attempt.maxScore });
        continue;
      }
    }
    if (submitted && inWindow(attempt!.submittedAt, window)) {
      report.submitted.push(row);
      continue;
    }
    if (!submitted && exam.closesAt) {
      if (inWindow(exam.closesAt, window)) report.missed.push(row);
      else if (exam.closesAt >= window.to && exam.closesAt < dueBy) report.due.push({ ...row, closesAt: exam.closesAt });
    }
  }
  return report;
}

export const reportIsEmpty = (report: GuardianChildReport): boolean =>
  !report.attendance.length && !report.lessons.length && !report.results.length && !report.submitted.length && !report.missed.length && !report.updates.length;

export const cairoClock = (now: Date): string =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);

export function reportTime(value: string | null | undefined, range: { default: string; from: string; to: string }): string {
  return value && /^\d{2}:\d{2}$/.test(value) && value >= range.from && value <= range.to ? value : range.default;
}

export interface PeriodSummary {
  from: Date;
  to: Date;
  present: number;
  late: number;
  absent: number;
  excused: number;
  attendanceRate: number | null;
  lessons: number;
  results: number;
  average: number | null;
  submitted: number;
  missed: number;
}

export function summarizePeriod(report: GuardianChildReport, window: ReportWindow): PeriodSummary {
  const count = (status: AttendanceStatus) => report.attendance.filter((row) => row.status === status).length;
  const present = count(AttendanceStatus.PRESENT);
  const late = count(AttendanceStatus.LATE);
  const absent = count(AttendanceStatus.ABSENT);
  const scored = report.results.filter((row) => row.maxScore > 0);
  const counted = present + late + absent;
  return {
    from: window.from,
    to: window.to,
    present,
    late,
    absent,
    excused: count(AttendanceStatus.EXCUSED),
    attendanceRate: counted ? Math.round(((present + late) / counted) * 100) : null,
    lessons: report.lessons.length,
    results: report.results.length,
    average: scored.length ? Math.round((scored.reduce((sum, row) => sum + row.score / row.maxScore, 0) / scored.length) * 100) : null,
    submitted: report.submitted.length + report.results.filter((row) => row.homework).length,
    missed: report.missed.length,
  };
}

export const periodIsEmpty = (summary: PeriodSummary): boolean =>
  !summary.present && !summary.late && !summary.absent && !summary.excused && !summary.lessons && !summary.results && !summary.submitted && !summary.missed;

export function reportPeriods(day: string): { weekly: string | null; monthly: string | null } {
  const date = new Date(`${day}T12:00:00Z`);
  const shift = (days: number) => new Date(date.getTime() + days * 86_400_000).toISOString().slice(0, 10);
  const friday = date.getUTCDay() === 5;
  const lastOfMonth = shift(1).slice(0, 7) !== day.slice(0, 7);
  return { weekly: friday ? shift(-6) : null, monthly: lastOfMonth ? `${day.slice(0, 7)}-01` : null };
}
