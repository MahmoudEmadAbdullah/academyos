import { createHmac, timingSafeEqual } from 'node:crypto';
import { ATTENDANCE_CODE_WINDOW_SEC, ATTENDANCE_GRACE_MIN } from 'src/shared/constants';
import { ATTENDANCE_OPEN_BEFORE_MIN } from '@academyos/constants';
import { AttendanceRejection, AttendanceStatus } from '@academyos/enums';

const MAC_LENGTH = 12;
const OBJECT_ID = /^[a-f0-9]{24}$/;

const windowOf = (now: number) => Math.floor(now / (ATTENDANCE_CODE_WINDOW_SEC * 1000));
const macOf = (secret: string, sessionId: string, window: number) =>
  createHmac('sha256', `attendance:${secret}`).update(`${sessionId}:${window}`).digest('base64url').slice(0, MAC_LENGTH);

export function attendanceCode(secret: string, sessionId: string, now: number): { code: string; expiresAt: number } {
  const window = windowOf(now);
  return {
    code: `${sessionId}.${window.toString(36)}.${macOf(secret, sessionId, window)}`,
    expiresAt: (window + 2) * ATTENDANCE_CODE_WINDOW_SEC * 1000,
  };
}

export function verifyAttendanceCode(
  secret: string,
  code: string,
  now: number,
): { sessionId: string } | { error: AttendanceRejection.INVALID | AttendanceRejection.EXPIRED } {
  const [sessionId, encoded, mac, extra] = String(code ?? '').trim().split('.');
  if (extra !== undefined || !OBJECT_ID.test(sessionId ?? '') || !/^[0-9a-z]{1,12}$/.test(encoded ?? '') || !mac) {
    return { error: AttendanceRejection.INVALID };
  }
  const window = parseInt(encoded, 36);
  const expected = Buffer.from(macOf(secret, sessionId, window));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { error: AttendanceRejection.INVALID };
  const current = windowOf(now);
  if (window > current || window < current - 1) return { error: AttendanceRejection.EXPIRED };
  return { sessionId };
}

export type CheckInVerdict =
  | { ok: true; status: AttendanceStatus.PRESENT | AttendanceStatus.LATE; lateMinutes: number }
  | { ok: false; reason: AttendanceRejection.NOT_OPEN | AttendanceRejection.CLOSED | AttendanceRejection.CANCELLED };

export function checkInVerdict(input: {
  startsAt: Date;
  durationMin: number;
  now: number;
  cancelled: boolean;
  graceMin?: number;
  openBeforeMin?: number;
}): CheckInVerdict {
  if (input.cancelled) return { ok: false, reason: AttendanceRejection.CANCELLED };
  const start = input.startsAt.getTime();
  const end = start + input.durationMin * 60_000;
  if (input.now < start - (input.openBeforeMin ?? ATTENDANCE_OPEN_BEFORE_MIN) * 60_000) return { ok: false, reason: AttendanceRejection.NOT_OPEN };
  if (input.now >= end) return { ok: false, reason: AttendanceRejection.CLOSED };
  const late = Math.floor((input.now - start) / 60_000);
  return late > (input.graceMin ?? ATTENDANCE_GRACE_MIN)
    ? { ok: true, status: AttendanceStatus.LATE, lateMinutes: late }
    : { ok: true, status: AttendanceStatus.PRESENT, lateMinutes: 0 };
}

export type AttendanceState = AttendanceStatus | 'not_started' | 'pending' | 'cancelled' | 'unmarked';

export function attendanceState(input: {
  status: AttendanceStatus | null;
  startsAt: Date;
  durationMin: number;
  now: number;
  cancelled: boolean;
  closed: boolean;
}): AttendanceState {
  if (input.status) return input.status;
  if (input.cancelled) return 'cancelled';
  const start = input.startsAt.getTime();
  if (input.now < start) return 'not_started';
  if (input.now < start + input.durationMin * 60_000) return 'pending';
  return input.closed ? AttendanceStatus.ABSENT : 'unmarked';
}

export interface AttendanceCounts {
  present: number;
  late: number;
  absent: number;
  excused: number;
  unmarked: number;
}

export function countAttendance(statuses: (AttendanceStatus | null)[]): AttendanceCounts {
  const counts: AttendanceCounts = { present: 0, late: 0, absent: 0, excused: 0, unmarked: 0 };
  for (const status of statuses) {
    if (status === AttendanceStatus.PRESENT) counts.present += 1;
    else if (status === AttendanceStatus.LATE) counts.late += 1;
    else if (status === AttendanceStatus.ABSENT) counts.absent += 1;
    else if (status === AttendanceStatus.EXCUSED) counts.excused += 1;
    else counts.unmarked += 1;
  }
  return counts;
}

export type SessionAttendancePhase = 'cancelled' | 'later' | 'open' | 'ended';

export function sessionAttendancePhase(input: {
  startsAt: Date;
  durationMin: number;
  now: number;
  cancelled: boolean;
  openBeforeMin?: number;
}): SessionAttendancePhase {
  if (input.cancelled) return 'cancelled';
  const start = input.startsAt.getTime();
  if (input.now < start - (input.openBeforeMin ?? ATTENDANCE_OPEN_BEFORE_MIN) * 60_000) return 'later';
  if (input.now >= start + input.durationMin * 60_000) return 'ended';
  return 'open';
}

export interface AttendanceSummary extends AttendanceCounts {
  rate: number | null;
}

export function summarizeAttendance(states: AttendanceState[]): AttendanceSummary {
  const counts: AttendanceCounts = { present: 0, late: 0, absent: 0, excused: 0, unmarked: 0 };
  for (const state of states) {
    if (state === AttendanceStatus.PRESENT) counts.present += 1;
    else if (state === AttendanceStatus.LATE) counts.late += 1;
    else if (state === AttendanceStatus.ABSENT) counts.absent += 1;
    else if (state === AttendanceStatus.EXCUSED) counts.excused += 1;
    else if (state === 'unmarked') counts.unmarked += 1;
  }
  const counted = counts.present + counts.late + counts.absent;
  return { ...counts, rate: counted ? (counts.present + counts.late) / counted : null };
}
