import type {
  AttendanceRejection as AttendanceRejectionEnum,
  AttendanceStatus as AttendanceStatusEnum,
  EnumKey,
} from '@academyos/enums';

export type AttendanceStatus = EnumKey<typeof AttendanceStatusEnum>;
export type AttendanceRejection = EnumKey<typeof AttendanceRejectionEnum>;

export interface StudentAttendance {
  session: string | null;
  title: string | null;
  courseTitle: string | null;
  startsAt: string | null;
  durationMin: number | null;
  place: string | null;
  status: AttendanceStatus | null;
  lateMinutes: number;
  checkedInAt: string | null;
  already: boolean;
  rejection: AttendanceRejection | null;
}

export const ATTEND_SLUG = '/attend';
export const ATTEND_PARAM = 'attend';

export type CheckInResult = { ok: true; attendance: StudentAttendance } | { ok: false; error: string };

export interface AttendCard {
  code: string;
  failed: boolean;
  attendance: StudentAttendance | null;
  when: string | null;
}
