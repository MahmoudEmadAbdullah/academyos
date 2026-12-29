import { sessionVisible, weeklyOccurrences } from './session-audience.util';

const viewer = { groups: ['g1'], paidCourses: ['c1'], freeCourses: ['f1'] };

describe('sessionVisible', () => {
  it('من غير كورس ولا مجموعة = للكل', () => {
    expect(sessionVisible({ course: null, group: null }, { groups: [], paidCourses: [], freeCourses: [] })).toBe(true);
  });

  it('بكورس = لازم وصول مدفوع أو كورس مجاني', () => {
    expect(sessionVisible({ course: 'c1', group: null }, viewer)).toBe(true);
    expect(sessionVisible({ course: 'f1', group: null }, viewer)).toBe(true);
    expect(sessionVisible({ course: 'c2', group: null }, viewer)).toBe(false);
  });

  it('بمجموعة = لازم عضوية', () => {
    expect(sessionVisible({ course: null, group: 'g1' }, viewer)).toBe(true);
    expect(sessionVisible({ course: null, group: 'g2' }, viewer)).toBe(false);
  });

  it('بالاتنين = الشرطين مع بعض', () => {
    expect(sessionVisible({ course: 'c1', group: 'g1' }, viewer)).toBe(true);
    expect(sessionVisible({ course: 'c1', group: 'g2' }, viewer)).toBe(false);
    expect(sessionVisible({ course: 'c2', group: 'g1' }, viewer)).toBe(false);
  });
});

describe('weeklyOccurrences', () => {
  it('نفس الساعة كل أسبوع', () => {
    const first = new Date('2026-10-17T16:00:00Z');
    const dates = weeklyOccurrences(first, 3).map((date) => date.toISOString());
    expect(dates).toEqual(['2026-10-17T16:00:00.000Z', '2026-10-24T16:00:00.000Z', '2026-10-31T16:00:00.000Z']);
  });

  it('أقل من واحد = مرّة واحدة', () => {
    expect(weeklyOccurrences(new Date(), 0)).toHaveLength(1);
  });
});
