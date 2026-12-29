import { ScoreInput, ScorePlatformService } from './score-platform.service';

const base: ScoreInput = {
  coursesPublished: 0,
  studentsTotal: 0,
  visits30: 0,
  enrollments30: 0,
  activeLearners30: 0,
  lessonsStarted30: 0,
  lessonsCompleted30: 0,
};

const score = (input: Partial<ScoreInput>) => new ScorePlatformService().execute({ ...base, ...input });

describe('ScorePlatformService', () => {
  it('من غير بيانات: اللي مايتقاسش `null` مش صفر', () => {
    const scores = score({});
    expect(scores.conversion).toBeNull();
    expect(scores.engagement).toBeNull();
    expect(scores.completion).toBeNull();
    expect(scores.content).toBe(0);
    expect(scores.traffic).toBe(0);
    expect(scores.overall).toBe(0);
  });

  it.each([
    [0, 0],
    [1, 50],
    [2, 70],
    [5, 100],
    [40, 100],
  ])('%i كورس منشور ← محتوى %i', (coursesPublished, content) => {
    expect(score({ coursesPublished }).content).toBe(content);
  });

  it('التحويل: ١٠٪ = ١٠٠، والأعلى مايعدّيش ١٠٠', () => {
    expect(score({ visits30: 100, enrollments30: 5 }).conversion).toBe(50);
    expect(score({ visits30: 100, enrollments30: 10 }).conversion).toBe(100);
    expect(score({ visits30: 10, enrollments30: 50 }).conversion).toBe(100);
  });

  it('التفاعل: نص الطلاب نشطين = ١٠٠', () => {
    expect(score({ studentsTotal: 100, activeLearners30: 25 }).engagement).toBe(50);
    expect(score({ studentsTotal: 100, activeLearners30: 50 }).engagement).toBe(100);
  });

  it('الإكمال: نسبة المكتمل للمبدوء', () => {
    expect(score({ lessonsStarted30: 40, lessonsCompleted30: 30 }).completion).toBe(75);
    expect(score({ lessonsStarted30: 2, lessonsCompleted30: 9 }).completion).toBe(100);
  });

  it('الزيارات لوغاريتمية وبتتشبّع عند ألف', () => {
    const few = score({ visits30: 10 }).traffic!;
    const some = score({ visits30: 100 }).traffic!;
    expect(few).toBeGreaterThan(0);
    expect(some).toBeGreaterThan(few);
    expect(score({ visits30: 1000 }).traffic).toBe(100);
    expect(score({ visits30: 50_000 }).traffic).toBe(100);
  });

  it('العامّة متوسّط المعروف بس — المجهول مايسحبهاش لتحت', () => {
    expect(score({ coursesPublished: 5 }).overall).toBe(50);
  });

  it('نفس الأرقام = نفس الدرجات', () => {
    const input = { coursesPublished: 3, studentsTotal: 80, visits30: 240, enrollments30: 12, activeLearners30: 30, lessonsStarted30: 90, lessonsCompleted30: 60 };
    expect(score(input)).toEqual(score(input));
  });
});
