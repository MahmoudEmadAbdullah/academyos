import { cairoDay } from 'src/shared/utils/cairo-day.util';
import { cairoDateTime, findConflicts, overlappingSlots, planSessions, weekdayOf } from './schedule-plan.util';

const SAT = 6;
const TUE = 2;

describe('schedule plan', () => {
  it('يوم الأسبوع من التاريخ', () => {
    expect(weekdayOf('2026-11-21')).toBe(SAT);
    expect(weekdayOf('2026-11-24')).toBe(TUE);
  });

  it('الساعة بتوقيت القاهرة — شتوي (+2) وصيفي (+3)', () => {
    expect(cairoDateTime('2026-12-05', '18:00').toISOString()).toBe('2026-12-05T16:00:00.000Z');
    expect(cairoDateTime('2026-07-04', '18:00').toISOString()).toBe('2026-07-04T15:00:00.000Z');
    expect(cairoDay(cairoDateTime('2026-12-05', '00:30'))).toBe('2026-12-05');
  });

  it('السبت والتلات لأسبوعين = ٤ حصص بالترتيب', () => {
    const plan = planSessions({
      startsOn: '2026-11-21',
      endsOn: '2026-12-04',
      slots: [
        { weekday: TUE, start: '18:00', durationMin: 60 },
        { weekday: SAT, start: '18:00', durationMin: 90 },
      ],
    });
    expect(plan.map((row) => row.day)).toEqual(['2026-11-21', '2026-11-24', '2026-11-28', '2026-12-01']);
    expect(plan[0].durationMin).toBe(90);
    expect(plan[0].slot).toBe(1);
  });

  it('العطلة مابتتعملش فيها حصّة، والفايت مابيتعملش تاني', () => {
    const plan = planSessions({
      startsOn: '2026-11-21',
      endsOn: '2026-12-05',
      slots: [{ weekday: SAT, start: '18:00', durationMin: 60 }],
      holidays: ['2026-11-28'],
      from: new Date('2026-11-22T00:00:00Z'),
    });
    expect(plan.map((row) => row.day)).toEqual(['2026-12-05']);
  });

  it('السقف بيقصّ', () => {
    const plan = planSessions({
      startsOn: '2026-01-01',
      endsOn: '2026-12-31',
      slots: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, start: '10:00', durationMin: 30 })),
      max: 10,
    });
    expect(plan).toHaveLength(10);
  });

  it('نهاية قبل البداية = مفيش حصص', () => {
    expect(planSessions({ startsOn: '2026-12-01', endsOn: '2026-11-01', slots: [{ weekday: SAT, start: '10:00', durationMin: 60 }] })).toEqual([]);
  });

  it('خانتين متداخلتين في نفس اليوم', () => {
    expect(
      overlappingSlots([
        { weekday: SAT, start: '18:00', durationMin: 90 },
        { weekday: SAT, start: '19:00', durationMin: 60 },
      ]),
    ).toEqual([0, 1]);
    expect(
      overlappingSlots([
        { weekday: SAT, start: '18:00', durationMin: 60 },
        { weekday: SAT, start: '19:00', durationMin: 60 },
        { weekday: TUE, start: '18:30', durationMin: 60 },
      ]),
    ).toBeNull();
  });

  describe('التعارض', () => {
    const plan = planSessions({ startsOn: '2026-11-21', endsOn: '2026-11-21', slots: [{ weekday: SAT, start: '18:00', durationMin: 60 }] });
    const at = (time: string) => cairoDateTime('2026-11-21', time);
    const other = (fields: Partial<{ room: string; group: string; course: string }>, time = '18:30', duration = 60) => ({
      _id: 'x',
      title: 'حصّة تانية',
      startsAt: at(time),
      durationMin: duration,
      room: fields.room ?? null,
      group: fields.group ?? null,
      course: fields.course ?? null,
    });
    const target = { room: 'r1', group: 'g1', course: 'c1' };

    it('نفس القاعة', () => expect(findConflicts(plan, [other({ room: 'r1' })], target)[0].kind).toBe('room'));
    it('نفس المجموعة', () => expect(findConflicts(plan, [other({ group: 'g1' })], target)[0].kind).toBe('group'));
    it('نفس الكورس (المدرّس)', () => expect(findConflicts(plan, [other({ course: 'c1', group: 'g2' })], target)[0].kind).toBe('course'));
    it('مفيش حاجة مشتركة = مفيش تعارض', () => expect(findConflicts(plan, [other({ room: 'r2', group: 'g2', course: 'c2' })], target)).toEqual([]));
    it('حصّة بتخلص وقت ما التانية بتبدأ = مفيش تعارض', () => expect(findConflicts(plan, [other({ room: 'r1' }, '17:00', 60)], target)).toEqual([]));
  });
});
