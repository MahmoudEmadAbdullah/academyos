import { attendanceCode, attendanceState, checkInVerdict, countAttendance, sessionAttendancePhase, summarizeAttendance, verifyAttendanceCode } from './attendance.util';
import { AttendanceRejection, AttendanceStatus } from '@academyos/enums';

const SESSION = '6afc455e1222caabe3813498';
const OTHER = '6afc455f1222caabe38134b3';
const T0 = Date.UTC(2026, 10, 17, 16, 0, 0);
const at = (h: number, m: number) => Date.UTC(2026, 10, 17, h - 2, m, 0);

describe('كود الحصّة', () => {
  it('بيتقبل في نافذته واللي بعدها، وبيموت بعد كده', () => {
    const { code } = attendanceCode('s', SESSION, T0);
    expect(verifyAttendanceCode('s', code, T0)).toEqual({ sessionId: SESSION });
    expect(verifyAttendanceCode('s', code, T0 + 20_000)).toEqual({ sessionId: SESSION });
    expect(verifyAttendanceCode('s', code, T0 + 45_000)).toEqual({ error: AttendanceRejection.EXPIRED });
  });
  it('كود بسرّ تاني أو لحصّة تانية متلاعب فيه مرفوض', () => {
    const { code } = attendanceCode('s', SESSION, T0);
    expect(verifyAttendanceCode('x', code, T0)).toEqual({ error: AttendanceRejection.INVALID });
    expect(verifyAttendanceCode('s', code.replace(SESSION, OTHER), T0)).toEqual({ error: AttendanceRejection.INVALID });
    expect(verifyAttendanceCode('s', 'hello', T0)).toEqual({ error: AttendanceRejection.INVALID });
    expect(verifyAttendanceCode('s', `${code}.x`, T0)).toEqual({ error: AttendanceRejection.INVALID });
  });
  it('كود من المستقبل مرفوض', () => {
    const { code } = attendanceCode('s', SESSION, T0 + 60_000);
    expect(verifyAttendanceCode('s', code, T0)).toEqual({ error: AttendanceRejection.EXPIRED });
  });
});

describe('checkInVerdict — مثال الملف: حصّة ٦:٠٠ لساعة وسماح ١٠ دقايق', () => {
  const session = { startsAt: new Date(at(18, 0)), durationMin: 60, cancelled: false };
  it('قبل الفتح', () => expect(checkInVerdict({ ...session, now: at(17, 40) })).toEqual({ ok: false, reason: AttendanceRejection.NOT_OPEN }));
  it('بدري جوّه الفتح = حاضر', () => expect(checkInVerdict({ ...session, now: at(17, 50) })).toMatchObject({ ok: true, status: AttendanceStatus.PRESENT }));
  it('٦:١٠ لسه حاضر', () => expect(checkInVerdict({ ...session, now: at(18, 10) })).toMatchObject({ status: AttendanceStatus.PRESENT, lateMinutes: 0 }));
  it('٦:١٢ متأخّر ١٢ دقيقة', () => expect(checkInVerdict({ ...session, now: at(18, 12) })).toEqual({ ok: true, status: AttendanceStatus.LATE, lateMinutes: 12 }));
  it('٧:٠٠ مرفوض', () => expect(checkInVerdict({ ...session, now: at(19, 0) })).toEqual({ ok: false, reason: AttendanceRejection.CLOSED }));
  it('الملغاة مرفوضة', () => expect(checkInVerdict({ ...session, cancelled: true, now: at(18, 5) })).toMatchObject({ reason: AttendanceRejection.CANCELLED }));
});

describe('attendanceState', () => {
  const base = { startsAt: new Date(at(18, 0)), durationMin: 60, cancelled: false, closed: false, status: null };
  it('السجلّ هو الحَكَم', () => expect(attendanceState({ ...base, status: AttendanceStatus.EXCUSED, now: at(20, 0) })).toBe(AttendanceStatus.EXCUSED));
  it('قبل البداية · جارية', () => {
    expect(attendanceState({ ...base, now: at(17, 0) })).toBe('not_started');
    expect(attendanceState({ ...base, now: at(18, 30) })).toBe('pending');
  });
  it('خلصت من غير قفل ≠ غياب', () => expect(attendanceState({ ...base, now: at(20, 0) })).toBe('unmarked'));
  it('خلصت واتقفلت = غياب', () => expect(attendanceState({ ...base, closed: true, now: at(20, 0) })).toBe(AttendanceStatus.ABSENT));
  it('ملغاة', () => expect(attendanceState({ ...base, cancelled: true, now: at(20, 0) })).toBe('cancelled'));
});

it('countAttendance', () => {
  expect(countAttendance([AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.LATE, null, AttendanceStatus.ABSENT])).toEqual({
    present: 1,
    late: 2,
    absent: 1,
    excused: 0,
    unmarked: 1,
  });
});

describe('sessionAttendancePhase', () => {
  const startsAt = new Date('2026-11-25T10:00:00Z');
  const at = (iso: string, cancelled = false) => sessionAttendancePhase({ startsAt, durationMin: 90, now: Date.parse(iso), cancelled });
  it('نفس حدود تسجيل الطالب: ربع ساعة قبل البداية لحد النهاية', () => {
    expect(at('2026-11-25T09:44:59Z')).toBe('later');
    expect(at('2026-11-25T09:45:00Z')).toBe('open');
    expect(at('2026-11-25T11:29:59Z')).toBe('open');
    expect(at('2026-11-25T11:30:00Z')).toBe('ended');
    expect(at('2026-11-25T10:30:00Z', true)).toBe('cancelled');
  });
  it('متّسقة مع checkInVerdict', () => {
    for (const iso of ['2026-11-25T09:40:00Z', '2026-11-25T09:50:00Z', '2026-11-25T11:00:00Z', '2026-11-25T11:40:00Z']) {
      const verdict = checkInVerdict({ startsAt, durationMin: 90, now: Date.parse(iso), cancelled: false });
      expect(at(iso) === 'open').toBe(verdict.ok);
    }
  });
});

describe('summarizeAttendance', () => {
  it('النسبة من اللي اتحسب بس — العذر و«لم يُسجَّل» برّه المقام', () => {
    const P = AttendanceStatus.PRESENT, L = AttendanceStatus.LATE, A = AttendanceStatus.ABSENT, E = AttendanceStatus.EXCUSED;
    const row = summarizeAttendance([P, P, L, A, E, 'unmarked', 'pending', 'not_started', 'cancelled']);
    expect(row).toMatchObject({ present: 2, late: 1, absent: 1, excused: 1, unmarked: 1 });
    expect(row.rate).toBeCloseTo(0.75);
  });
  it('مفيش حصّة محسوبة = null مش صفر', () => {
    expect(summarizeAttendance([AttendanceStatus.EXCUSED, 'unmarked']).rate).toBeNull();
    expect(summarizeAttendance([]).rate).toBeNull();
  });
});
