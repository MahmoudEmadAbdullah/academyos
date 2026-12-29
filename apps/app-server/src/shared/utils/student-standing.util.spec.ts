import { studentStanding } from './student-standing.util';

const empty = { attendance: { present: 0, late: 0, absent: 0, excused: 0 }, lessons: { completed: 0, total: 0 }, homework: { submitted: 0, due: 0 }, grades: [] };

describe('studentStanding', () => {
  it('من غير بيانات = «بيانات غير كافية» مش صفر', () => {
    expect(studentStanding(empty)).toMatchObject({ score: null, insufficient: true });
  });
  it('جزء واحد وزنه أقل من النصّ مش كفاية', () => {
    expect(studentStanding({ ...empty, attendance: { present: 10, late: 0, absent: 0, excused: 0 } }).insufficient).toBe(true);
  });
  it('الجزء من غير بيانات مايتحسبش صفر — الرقم من المتاح بأوزانه', () => {
    const result = studentStanding({ ...empty, attendance: { present: 8, late: 0, absent: 2, excused: 3 }, lessons: { completed: 5, total: 10 } });
    expect(result.score).toBe(66);
    expect(result.parts.find((part) => part.key === 'homework')?.value).toBeNull();
  });
  it('المتأخّر نصّ حضور، والعذر برّه المقام', () => {
    const result = studentStanding({ ...empty, attendance: { present: 1, late: 2, absent: 1, excused: 5 }, lessons: { completed: 1, total: 1 } });
    expect(result.parts[0].value).toBe(0.5);
  });
  it('الكامل ١٠٠ والصفر صفر', () => {
    const full = { attendance: { present: 4, late: 0, absent: 0, excused: 0 }, lessons: { completed: 3, total: 3 }, homework: { submitted: 2, due: 2 }, grades: [1, 1] };
    expect(studentStanding(full).score).toBe(100);
    const none = { attendance: { present: 0, late: 0, absent: 4, excused: 0 }, lessons: { completed: 0, total: 3 }, homework: { submitted: 0, due: 2 }, grades: [0] };
    expect(studentStanding(none).score).toBe(0);
  });
});
