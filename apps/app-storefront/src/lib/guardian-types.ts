import type { AttendanceStatus, EnumKey } from '@academyos/enums';

export interface MyGuardian {
  name: string | null;
  phone: string | null;
  email: string | null;
  consentAt: string | null;
  optOutAt: string | null;
}

export const GUARDIAN_SLUG = '/guardian';

export interface GuardianHome {
  email: string;
  children: { link: string; name: string }[];
  pending: number;
}

export type GuardianAttendanceStatus = EnumKey<typeof AttendanceStatus>;
export type GuardianAssessmentState = 'not_started' | 'in_progress' | 'submitted' | 'result' | 'missed';

export interface GuardianChild {
  name: string;
  today: { title: string; startsAt: string; durationMin: number; place: string | null; online: boolean; cancelled: boolean }[];
  attendance: {
    present: number;
    late: number;
    absent: number;
    excused: number;
    recent: { title: string; startsAt: string; status: GuardianAttendanceStatus; lateMinutes: number }[];
  };
  courses: {
    title: string;
    completed: number;
    total: number;
    lessons: { title: string; kind: string; opened: boolean; coverage: number | null; completed: boolean; homework: boolean }[];
  }[];
  assessments: { title: string; homework: boolean; state: GuardianAssessmentState; score: number | null; maxScore: number | null; closesAt: string | null }[];
}

export interface GuardianReportItem {
  title: string;
  homework: boolean;
  score: number | null;
  maxScore: number | null;
  closesAt: string | null;
}

export interface GuardianPeriodSummary {
  from: string;
  to: string;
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

export interface GuardianReportChild {
  name: string;
  weekly: GuardianPeriodSummary | null;
  monthly: GuardianPeriodSummary | null;
  attendance: { title: string; startsAt: string; status: GuardianAttendanceStatus; lateMinutes: number }[];
  lessons: { title: string; course: string }[];
  results: GuardianReportItem[];
  submitted: GuardianReportItem[];
  missed: GuardianReportItem[];
  due: GuardianReportItem[];
  updates: {
    kind: 'attendance' | 'grade';
    title: string;
    date: string | null;
    statusFrom: GuardianAttendanceStatus | null;
    statusTo: GuardianAttendanceStatus | null;
    scoreFrom: number | null;
    scoreTo: number | null;
    maxScore: number | null;
  }[];
}

export interface GuardianReport {
  _id: string;
  day: string;
  from: string;
  to: string;
  children: GuardianReportChild[];
}

export interface GuardianReports {
  reports: { _id: string; day: string; children: string[]; opened: boolean }[];
  emailMuted: boolean;
}

export type GuardianActionResult = { ok: true; message?: string; otpId?: string } | { ok: false; error: string };
