import { canSeeResult, resultsOpen } from './result-visibility.util';
import { AttemptStatus, ExamResultPolicy, ExamStatus } from '@academyos/enums';

const NOW = new Date('2026-11-18T12:00:00Z');
const before = new Date('2026-11-18T11:00:00Z');
const after = new Date('2026-11-18T13:00:00Z');
const graded = { status: AttemptStatus.GRADED };
const base = {
  status: ExamStatus.CLOSED,
  closesAt: before,
  resultsReleasedAt: null,
  releaseAt: null,
};

describe('canSeeResult', () => {
  it('فوري: أول ما تصحيحه يخلص', () => {
    expect(
      canSeeResult(
        {
          ...base,
          status: ExamStatus.PUBLISHED,
          closesAt: after,
          resultPolicy: ExamResultPolicy.IMMEDIATE,
        },
        graded,
        NOW,
      ),
    ).toBe(true);
  });
  it('مقالي لسه ماتصحّحش: مابتطلعش (مش صفر) حتى لو اتعلنت', () => {
    expect(
      canSeeResult(
        {
          ...base,
          resultPolicy: ExamResultPolicy.MANUAL,
          resultsReleasedAt: before,
        },
        { status: AttemptStatus.SUBMITTED },
        NOW,
      ),
    ).toBe(false);
  });
  it('يدوي: بعد الإعلان بس', () => {
    expect(
      canSeeResult(
        { ...base, resultPolicy: ExamResultPolicy.MANUAL },
        graded,
        NOW,
      ),
    ).toBe(false);
    expect(
      canSeeResult(
        {
          ...base,
          resultPolicy: ExamResultPolicy.MANUAL,
          resultsReleasedAt: before,
        },
        graded,
        NOW,
      ),
    ).toBe(true);
  });
  it('مجدول: الميعاد جه والامتحان اتقفل — حتى قبل ما المهمّة تعدّي', () => {
    expect(
      canSeeResult(
        {
          ...base,
          resultPolicy: ExamResultPolicy.SCHEDULED,
          releaseAt: before,
        },
        graded,
        NOW,
      ),
    ).toBe(true);
    expect(
      canSeeResult(
        { ...base, resultPolicy: ExamResultPolicy.SCHEDULED, releaseAt: after },
        graded,
        NOW,
      ),
    ).toBe(false);
  });
  it('مجدول وميعاده عدّى بس الامتحان لسه مفتوح: لأ (الإجابات ماتطلعش للي لسه بيمتحن)', () => {
    expect(
      resultsOpen(
        {
          ...base,
          status: ExamStatus.PUBLISHED,
          closesAt: after,
          resultPolicy: ExamResultPolicy.SCHEDULED,
          releaseAt: before,
        },
        NOW,
      ),
    ).toBe(false);
  });
  it('السحب (resultsReleasedAt = null + يدوي) بيقفل', () => {
    expect(
      canSeeResult(
        {
          ...base,
          resultPolicy: ExamResultPolicy.MANUAL,
          resultsReleasedAt: null,
        },
        graded,
        NOW,
      ),
    ).toBe(false);
  });
  it('من غير محاولة: لأ', () => {
    expect(
      canSeeResult(
        { ...base, resultPolicy: ExamResultPolicy.IMMEDIATE },
        null,
        NOW,
      ),
    ).toBe(false);
  });
});
