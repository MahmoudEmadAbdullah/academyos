import { expandLegacyActions, withImpliedPlatformReads } from './platform-actions.util';
import { PlatformAction } from '@academyos/enums';

const A = PlatformAction;

describe('expandLegacyActions', () => {
  it('دور قديم بكتابة الكورسات بياخد العروض والمراجعة والجدول', () => {
    const out = expandLegacyActions([A.PLATFORM_COURSES_READ, A.PLATFORM_COURSES_WRITE], undefined);
    expect(out).toEqual(
      expect.arrayContaining([
        A.PLATFORM_OFFERS_READ,
        A.PLATFORM_OFFERS_WRITE,
        A.PLATFORM_REVIEWS_READ,
        A.PLATFORM_REVIEWS_MODERATE,
        A.PLATFORM_SCHEDULE_READ,
        A.PLATFORM_SCHEDULE_WRITE,
      ]),
    );
  });

  it('قراءة الكورسات بس ← قراءة الجديدة بس', () => {
    const out = expandLegacyActions([A.PLATFORM_COURSES_READ], 1);
    expect(out).toContain(A.PLATFORM_OFFERS_READ);
    expect(out).not.toContain(A.PLATFORM_OFFERS_WRITE);
  });

  it('دور اتحفظ بالإصدار الحالي مابيتوسّعش — ده اللي بيخلّي الفصل له معنى', () => {
    const out = expandLegacyActions([A.PLATFORM_COURSES_WRITE], 2);
    expect(out).toEqual([A.PLATFORM_COURSES_WRITE]);
  });

  it('دور قديم بصلاحية مااتفصلش منها حاجة مابياخدش حاجة', () => {
    expect(expandLegacyActions([A.PLATFORM_MEDIA_READ], undefined)).toEqual([A.PLATFORM_MEDIA_READ]);
  });

  it('الإصدار ٤: الجدول بيجيب الحضور والقوالب، والتصحيح بيجيب الإعلان، والطلاب بيجيب سجلّ التقارير', () => {
    expect(expandLegacyActions([A.PLATFORM_SCHEDULE_READ, A.PLATFORM_SCHEDULE_WRITE], 3)).toEqual(
      expect.arrayContaining([A.PLATFORM_ATTENDANCE_READ, A.PLATFORM_ATTENDANCE_EDIT, A.PLATFORM_SCHEDULE_MANAGE]),
    );
    expect(expandLegacyActions([A.PLATFORM_SCHEDULE_READ], 3)).not.toContain(A.PLATFORM_ATTENDANCE_EDIT);
    expect(expandLegacyActions([A.PLATFORM_EXAMS_GRADE], 3)).toContain(A.PLATFORM_EXAMS_RESULTS);
    expect(expandLegacyActions([A.PLATFORM_STUDENTS_READ], 3)).toContain(A.PLATFORM_GUARDIAN_REPORTS);
    expect(expandLegacyActions([A.PLATFORM_SCHEDULE_WRITE], 4)).toEqual([A.PLATFORM_SCHEDULE_WRITE]);
  });

  it('السلسلة: دور الإصدار الأول بكتابة الكورسات بيوصل للحضور (٢ ← ٤)', () => {
    expect(expandLegacyActions([A.PLATFORM_COURSES_WRITE], undefined)).toEqual(
      expect.arrayContaining([A.PLATFORM_SCHEDULE_WRITE, A.PLATFORM_ATTENDANCE_EDIT, A.PLATFORM_SCHEDULE_MANAGE]),
    );
  });

  it('دور قبل الإصدار ٣ بإعدادات المنصّة بياخد الصفحات القانونية', () => {
    const out = expandLegacyActions([A.PLATFORM_SETTINGS_READ, A.PLATFORM_SETTINGS_WRITE], 2);
    expect(out).toEqual(expect.arrayContaining([A.PLATFORM_LEGAL_READ, A.PLATFORM_LEGAL_WRITE]));
    expect(expandLegacyActions([A.PLATFORM_SETTINGS_READ], 2)).not.toContain(A.PLATFORM_LEGAL_WRITE);
    expect(expandLegacyActions([A.PLATFORM_SETTINGS_WRITE], 3)).toEqual([A.PLATFORM_SETTINGS_WRITE]);
  });

  it('مابيكرّرش', () => {
    const out = expandLegacyActions([A.PLATFORM_COURSES_READ, A.PLATFORM_OFFERS_READ], undefined);
    expect(out.filter((a) => a === A.PLATFORM_OFFERS_READ)).toHaveLength(1);
  });
});

describe('withImpliedPlatformReads', () => {
  it('الكتابة بتجيب القراءة', () => {
    expect(withImpliedPlatformReads([A.PLATFORM_OFFERS_WRITE])).toEqual([A.PLATFORM_OFFERS_WRITE, A.PLATFORM_OFFERS_READ]);
    expect(withImpliedPlatformReads([A.PLATFORM_REVIEWS_MODERATE])).toContain(A.PLATFORM_REVIEWS_READ);
  });

  it('التصحيح بيجيب قراءة الامتحانات مش كتابتها', () => {
    const out = withImpliedPlatformReads([A.PLATFORM_EXAMS_GRADE]);
    expect(out).toContain(A.PLATFORM_EXAMS_READ);
    expect(out).not.toContain(A.PLATFORM_EXAMS_WRITE);
  });
});
