import { BoardEntryLike, DEFAULT_BOARD_SETTINGS, blocking, entryIssues, settingsError, suggestSlots } from './board.util';

const S = DEFAULT_BOARD_SETTINGS;
const SAT = 6;
const e = (over: Partial<BoardEntryLike>): BoardEntryLike => ({
  id: null,
  weekday: SAT,
  start: '10:00',
  durationMin: 90,
  room: 'r1',
  instructor: 't1',
  group: 'g1',
  title: 'حصّة',
  ...over,
});
const kinds = (issues: ReturnType<typeof entryIssues>) => issues.map((row) => `${row.kind}:${row.severity}`).sort();

describe('entryIssues — حدود اليوم', () => {
  it('حصّة سليمة مالهاش مشاكل', () => expect(entryIssues(e({}), [], S)).toEqual([]));
  it('الجمعة مش يوم عمل', () => expect(kinds(entryIssues(e({ weekday: 5 }), [], S))).toEqual(['day:block']));
  it('قبل بداية اليوم أو بعد نهايته', () => {
    expect(kinds(entryIssues(e({ start: '08:30' }), [], S))).toContain('hours:block');
    expect(kinds(entryIssues(e({ start: '20:00' }), [], S))).toContain('hours:block');
    expect(entryIssues(e({ start: '19:30' }), [], S)).toEqual([]);
  });
  it('برّه التجزئة (البداية أو المدّة)', () => {
    expect(kinds(entryIssues(e({ start: '10:15' }), [], S))).toEqual(['step:block']);
    expect(kinds(entryIssues(e({ durationMin: 75 }), [], S))).toEqual(['step:block']);
    expect(entryIssues(e({ start: '10:15', durationMin: 45 }), [], { ...S, step: 15 })).toEqual([]);
  });
  it('الاستراحة مقفولة', () => {
    const withBreak = { ...S, breaks: [{ start: '13:30', end: '14:00' }] };
    expect(kinds(entryIssues(e({ start: '13:00' }), [], withBreak))).toEqual(['break:block']);
    expect(entryIssues(e({ start: '12:00' }), [], withBreak)).toEqual([]);
  });
});

describe('entryIssues — التعارضات', () => {
  const other = e({ id: 'x', instructor: 't2', group: 'g2', title: 'تانية' });
  it('القاعة مشغولة', () => expect(kinds(entryIssues(e({ start: '11:00' }), [other], S))).toEqual(['room:block']));
  it('حصّتين ورا بعض في نفس القاعة عادي — إلا لو فيه فاصل', () => {
    expect(entryIssues(e({ start: '11:30' }), [other], S)).toEqual([]);
    expect(kinds(entryIssues(e({ start: '11:30' }), [other], { ...S, gapMin: 10 }))).toEqual(['room:block']);
  });
  it('الأونلاين مابيشغلش عمود', () => expect(entryIssues(e({ room: null }), [{ ...other, room: null }], S)).toEqual([]));
  it('المدرّس في مكانين (حتى لو أونلاين)', () => {
    const online = e({ id: 'y', room: null, group: 'g3' });
    expect(kinds(entryIssues(e({ room: 'r2', group: 'g4' }), [online], S))).toEqual(['instructor:block']);
  });
  it('المجموعة في حصّتين', () => {
    const busy = e({ id: 'z', room: 'r2', instructor: 't3' });
    expect(kinds(entryIssues(e({}), [busy], S))).toEqual(['group:block']);
  });
  it('يوم تاني مالوش دعوة', () => expect(entryIssues(e({ weekday: 0 }), [other], S)).toEqual([]));
  it('الحصّة نفسها (تعديل) مش تعارض مع نفسها', () => expect(entryIssues(e({ id: 'x' }), [other], S)).toEqual([]));
  it('المدرّس في حصّة ورا حصّة من غير تداخل = سليم', () => {
    const next = e({ id: 'w', room: 'r9', group: 'g9', start: '11:30' });
    expect(entryIssues(e({}), [next], S)).toEqual([]);
  });
  it('المجموعة أكبر من القاعة = تنبيه', () => {
    expect(kinds(entryIssues(e({}), [], S, { roomCapacity: 20, groupSize: 32 }))).toEqual(['capacity:warn']);
    expect(entryIssues(e({}), [], S, { roomCapacity: 40, groupSize: 32 })).toEqual([]);
  });
});

describe('entryIssues — مرّة واحدة', () => {
  const weekly = e({ id: 'w', instructor: 't2', group: 'g2' });
  it('مرّة واحدة بتتعارض مع الأسبوعي في نفس اليوم', () => {
    expect(kinds(entryIssues(e({ once: '2026-11-21', start: '11:00' }), [weekly], S))).toEqual(['room:block']);
  });
  it('مرّتين في تاريخين مختلفين مابيتعارضوش', () => {
    const other = { ...weekly, once: '2026-11-28' };
    expect(entryIssues(e({ once: '2026-11-21' }), [other], S)).toEqual([]);
    expect(kinds(entryIssues(e({ once: '2026-11-28' }), [other], S))).toEqual(['room:block']);
  });
  it('اقتراحات المرّة الواحدة في يومها بس', () => {
    const slots = suggestSlots(e({ once: '2026-11-21' }), [weekly], S, ['r1']);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((slot) => slot.weekday === SAT)).toBe(true);
  });
});

describe('suggestSlots', () => {
  it('أقرب مكان فاضي في نفس اليوم والقاعة الأول', () => {
    const busy = [e({ id: 'a', instructor: 't9', group: 'g9' })];
    const [first] = suggestSlots(e({}), busy, S, ['r1', 'r2']);
    expect(first).toEqual({ weekday: SAT, start: '10:00', room: 'r2' });
    const sameRoom = suggestSlots(e({}), busy, S, ['r1']);
    expect(sameRoom[0]).toEqual({ weekday: SAT, start: '11:30', room: 'r1' });
  });
  it('كل الاقتراحات سليمة', () => {
    const busy = [e({ id: 'a', room: 'r2', group: 'g9' })];
    for (const slot of suggestSlots(e({}), busy, S, ['r1'])) {
      expect(blocking(entryIssues({ ...e({}), ...slot }, busy, S))).toEqual([]);
    }
  });
});

describe('settingsError', () => {
  it('الافتراضي سليم', () => expect(settingsError(S)).toBeNull());
  it('اليوم أقصر من ساعة أو تجزئة غريبة', () => {
    expect(settingsError({ ...S, dayEnd: '09:30' })).toBe('hours');
    expect(settingsError({ ...S, step: 20 })).toBe('step');
    expect(settingsError({ ...S, workDays: [] })).toBe('days');
    expect(settingsError({ ...S, defaultDurationMin: 50 })).toBe('duration');
    expect(settingsError({ ...S, breaks: [{ start: '08:00', end: '08:30' }] })).toBe('breaks');
  });
});
