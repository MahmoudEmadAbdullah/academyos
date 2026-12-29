import { buildGuardianReport, cairoClock, periodIsEmpty, reportIsEmpty, reportPeriods, reportTime, summarizePeriod, ReportAssessment, ReportRecord } from './guardian-report.util';
import {
  AttemptStatus,
  AttendanceStatus,
  ExamKind,
  ExamResultPolicy,
  ExamStatus,
} from '@academyos/enums';

const at = (iso: string) => new Date(iso);
const window = { from: at('2026-11-16T18:30:00Z'), to: at('2026-11-17T18:30:00Z') };
const record = (over: Partial<ReportRecord>): ReportRecord => ({
  title: 'فيزياء',
  startsAt: at('2026-11-17T10:00:00Z'),
  closedAt: at('2026-11-17T11:30:00Z'),
  status: AttendanceStatus.PRESENT,
  lateMinutes: 0,
  edits: [],
  ...over,
});
const exam = (over: Partial<ReportAssessment['exam']> = {}): ReportAssessment['exam'] => ({
  title: 'امتحان الفصل',
  status: ExamStatus.CLOSED,
  resultPolicy: ExamResultPolicy.MANUAL,
  resultsReleasedAt: null,
  releaseAt: null,
  closesAt: at('2026-11-15T10:00:00Z'),
  ...over,
});
const graded = { status: AttemptStatus.GRADED, score: 8, maxScore: 10, submittedAt: at('2026-11-15T09:00:00Z'), updatedAt: at('2026-11-15T09:05:00Z'), corrections: [] };
const build = (input: Partial<Parameters<typeof buildGuardianReport>[0]>) =>
  buildGuardianReport({ records: [], lessons: [], assessments: [], ...input }, window, 24);

describe('buildGuardianReport', () => {
  it('حصّة لسه مفتوحة وقت التجميع مش غياب', () => {
    const report = build({ records: [record({ closedAt: null, status: AttendanceStatus.ABSENT })] });
    expect(report.attendance).toEqual([]);
    expect(reportIsEmpty(report)).toBe(true);
  });

  it('الحصّة اللي اتقفلت في النافذة بحالتها', () => {
    const report = build({ records: [record({ status: AttendanceStatus.LATE, lateMinutes: 12 })] });
    expect(report.attendance).toEqual([{ title: 'فيزياء', startsAt: at('2026-11-17T10:00:00Z'), status: AttendanceStatus.LATE, lateMinutes: 12 }]);
  });

  it('حصّة اتقفلت بعد التجميع بتدخل تقرير بكرة بتاريخها الأصلي', () => {
    const late = record({ startsAt: at('2026-11-17T17:00:00Z'), closedAt: at('2026-11-17T19:00:00Z') });
    expect(build({ records: [late] }).attendance).toEqual([]);
    const tomorrow = buildGuardianReport({ records: [late], lessons: [], assessments: [] }, { from: window.to, to: at('2026-11-18T18:30:00Z') }, 24);
    expect(tomorrow.attendance[0].startsAt).toEqual(at('2026-11-17T17:00:00Z'));
  });

  it('تعديل حضور حصّة قديمة = سطر تحديث بتاريخها', () => {
    const old = record({
      startsAt: at('2026-11-14T10:00:00Z'),
      closedAt: at('2026-11-14T12:00:00Z'),
      status: AttendanceStatus.EXCUSED,
      edits: [{ at: at('2026-11-17T09:00:00Z'), from: AttendanceStatus.ABSENT, to: AttendanceStatus.EXCUSED }],
    });
    expect(build({ records: [old] }).updates).toEqual([
      { kind: 'attendance', title: 'فيزياء', date: at('2026-11-14T10:00:00Z'), from: AttendanceStatus.ABSENT, to: AttendanceStatus.EXCUSED },
    ]);
  });

  it('تعديل رجّع الحالة زي ما كانت مالوش سطر', () => {
    const old = record({
      closedAt: at('2026-11-14T12:00:00Z'),
      edits: [
        { at: at('2026-11-17T09:00:00Z'), from: AttendanceStatus.PRESENT, to: AttendanceStatus.ABSENT },
        { at: at('2026-11-17T09:10:00Z'), from: AttendanceStatus.ABSENT, to: AttendanceStatus.PRESENT },
      ],
    });
    expect(build({ records: [old] }).updates).toEqual([]);
  });

  it('الدرس اللي خلص في النافذة', () => {
    const report = build({ lessons: [{ title: 'الدرس ١', course: 'فيزياء', completedAt: at('2026-11-17T08:00:00Z') }, { title: 'قديم', course: 'فيزياء', completedAt: at('2026-11-10T08:00:00Z') }] });
    expect(report.lessons).toEqual([{ title: 'الدرس ١', course: 'فيزياء' }]);
  });

  it('النتيجة اللي ماتعلنتش مابتظهرش — والتسليم بس', () => {
    const report = build({ assessments: [{ exam: exam(), attempt: { ...graded, submittedAt: at('2026-11-17T09:00:00Z') } }] });
    expect(report.results).toEqual([]);
    expect(report.submitted).toEqual([{ title: 'امتحان الفصل', homework: false }]);
  });

  it('النتيجة اللي اتعلنت في النافذة بدرجتها', () => {
    const report = build({ assessments: [{ exam: exam({ resultsReleasedAt: at('2026-11-17T12:00:00Z') }), attempt: graded }] });
    expect(report.results).toEqual([{ title: 'امتحان الفصل', homework: false, score: 8, maxScore: 10 }]);
  });

  it('مقالي من غير درجة بعد الإعلان مالوش نتيجة (مش صفر)', () => {
    const report = build({ assessments: [{ exam: exam({ resultsReleasedAt: at('2026-11-17T12:00:00Z') }), attempt: { ...graded, status: AttemptStatus.SUBMITTED } }] });
    expect(report.results).toEqual([]);
  });

  it('مقالي اتصحّح بعد إعلان قديم = النتيجة تظهر في النافذة', () => {
    const report = build({ assessments: [{ exam: exam({ resultsReleasedAt: at('2026-11-15T12:00:00Z') }), attempt: { ...graded, updatedAt: at('2026-11-17T10:00:00Z') } }] });
    expect(report.results).toHaveLength(1);
  });

  it('الفوري بيظهر مع التصحيح', () => {
    const report = build({ assessments: [{ exam: exam({ resultPolicy: ExamResultPolicy.IMMEDIATE }), attempt: { ...graded, updatedAt: at('2026-11-17T10:00:00Z') } }] });
    expect(report.results).toHaveLength(1);
  });

  it('تعديل درجة كان شايفها = سطر تحديث بالقديمة والجديدة', () => {
    const report = build({
      assessments: [
        {
          exam: exam({ resultsReleasedAt: at('2026-11-15T12:00:00Z') }),
          attempt: { ...graded, score: 9, updatedAt: at('2026-11-17T10:00:00Z'), corrections: [{ at: at('2026-11-17T10:00:00Z'), from: 8, to: 9 }] },
        },
      ],
    });
    expect(report.results).toEqual([]);
    expect(report.updates).toEqual([{ kind: 'grade', title: 'امتحان الفصل', from: 8, to: 9, maxScore: 10 }]);
  });

  it('واجب فات ميعاده من غير تسليم = «لم يسلّم»، وبيقفل بكرة = «مطلوب»', () => {
    const report = build({
      assessments: [
        { exam: exam({ kind: ExamKind.HOMEWORK, title: 'واجب ١', closesAt: at('2026-11-17T08:00:00Z') }), attempt: null },
        { exam: exam({ kind: ExamKind.HOMEWORK, title: 'واجب ٢', status: ExamStatus.PUBLISHED, closesAt: at('2026-11-18T08:00:00Z') }), attempt: null },
        { exam: exam({ kind: ExamKind.HOMEWORK, title: 'واجب ٣', status: ExamStatus.PUBLISHED, closesAt: at('2026-11-25T08:00:00Z') }), attempt: null },
      ],
    });
    expect(report.missed).toEqual([{ title: 'واجب ١', homework: true }]);
    expect(report.due).toEqual([{ title: 'واجب ٢', homework: true, closesAt: at('2026-11-18T08:00:00Z') }]);
    expect(reportIsEmpty({ ...report, missed: [] })).toBe(true);
  });
});

describe('reportTime · cairoClock', () => {
  it('الوقت برّه النافذة بيرجع للافتراضي', () => {
    const range = { default: '20:30', from: '18:00', to: '21:00' };
    expect(reportTime('19:15', range)).toBe('19:15');
    expect(reportTime('23:00', range)).toBe('20:30');
    expect(reportTime('7:5', range)).toBe('20:30');
    expect(reportTime(null, range)).toBe('20:30');
  });
  it('الساعة بتوقيت القاهرة', () => {
    expect(cairoClock(at('2026-11-17T18:30:00Z'))).toBe('20:30');
  });
});

describe('الملحق الأسبوعي والشهري', () => {
  it('الجمعة = أسبوع من السبت، وآخر الشهر = الشهر كله، والاتنين ممكن في نفس اليوم', () => {
    expect(reportPeriods('2026-11-20')).toEqual({ weekly: '2026-11-14', monthly: null });
    expect(reportPeriods('2026-11-30')).toEqual({ weekly: null, monthly: '2026-11-01' });
    expect(reportPeriods('2026-07-31')).toEqual({ weekly: '2026-07-25', monthly: '2026-07-01' });
    expect(reportPeriods('2026-11-18')).toEqual({ weekly: null, monthly: null });
    expect(reportPeriods('2028-02-29')).toEqual({ weekly: null, monthly: '2028-02-01' });
  });

  it('الأرقام: الحضور بالمتأخّر والعذر برّه، والمتوسّط من المعلن بس', () => {
    const summary = summarizePeriod(
      {
        attendance: [
          { title: 'أ', startsAt: at('2026-11-15T10:00:00Z'), status: AttendanceStatus.PRESENT, lateMinutes: 0 },
          { title: 'ب', startsAt: at('2026-11-16T10:00:00Z'), status: AttendanceStatus.LATE, lateMinutes: 5 },
          { title: 'ج', startsAt: at('2026-11-17T10:00:00Z'), status: AttendanceStatus.ABSENT, lateMinutes: 0 },
          { title: 'د', startsAt: at('2026-11-18T10:00:00Z'), status: AttendanceStatus.EXCUSED, lateMinutes: 0 },
        ],
        lessons: [{ title: 'د١', course: 'ف' }],
        results: [
          { title: 'امتحان', homework: false, score: 8, maxScore: 10 },
          { title: 'واجب', homework: true, score: 3, maxScore: 5 },
        ],
        submitted: [{ title: 'واجب ٢', homework: true }],
        missed: [{ title: 'واجب ٣', homework: true }],
        due: [],
        updates: [],
      },
      window,
    );
    expect(summary).toMatchObject({ present: 1, late: 1, absent: 1, excused: 1, attendanceRate: 67, lessons: 1, results: 2, average: 70, submitted: 2, missed: 1 });
    expect(periodIsEmpty(summary)).toBe(false);
  });

  it('فترة من غير حاجة = فاضية، والنسب `null` مش صفر', () => {
    const summary = summarizePeriod({ attendance: [], lessons: [], results: [], submitted: [], missed: [], due: [], updates: [] }, window);
    expect(summary.attendanceRate).toBeNull();
    expect(summary.average).toBeNull();
    expect(periodIsEmpty(summary)).toBe(true);
  });
});
