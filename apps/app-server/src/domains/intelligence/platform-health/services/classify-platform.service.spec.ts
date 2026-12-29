import { ClassifyPlatformService, StageSignals } from './classify-platform.service';
import { PlatformStage } from '@academyos/enums';

const base: StageSignals = {
  ageDays: 100,
  coursesPublished: 1,
  enrollmentsTotal: 100,
  enrollments30: 0,
  enrollmentsPrev30: 0,
  enrollments90: 0,
  activity30: 1,
};

const stageOf = (signals: Partial<StageSignals>) => new ClassifyPlatformService().execute({ ...base, ...signals });

describe('ClassifyPlatformService', () => {
  const empty = { enrollmentsTotal: 0, coursesPublished: 0, activity30: 0 };

  it.each([
    [0, PlatformStage.SETUP],
    [13, PlatformStage.SETUP],
    [14, PlatformStage.STALLED],
    [400, PlatformStage.STALLED],
  ])('من غير كورس ولا طلاب، عمرها %i يومًا ← %s', (ageDays, stage) => {
    expect(stageOf({ ...empty, ageDays })).toBe(stage);
  });

  it('كورس منشور ومحدّش التحق ← جاهزة، مهما كان عمرها', () => {
    expect(stageOf({ ...empty, coursesPublished: 3, ageDays: 1 })).toBe(PlatformStage.READY);
    expect(stageOf({ ...empty, coursesPublished: 3, ageDays: 400 })).toBe(PlatformStage.READY);
  });

  it('ليها طلاب وكورساتها اترجعت مسوّدة ← مش «بتتجهّز»', () => {
    expect(stageOf({ coursesPublished: 0, enrollments30: 3 })).toBe(PlatformStage.FIRST_STUDENTS);
  });

  it('ليها طلاب ومفيش أي حركة في ٣٠ يومًا ← ساكنة', () => {
    expect(stageOf({ activity30: 0 })).toBe(PlatformStage.DORMANT);
    expect(stageOf({ activity30: 5, enrollments30: 0 })).toBe(PlatformStage.FIRST_STUDENTS);
  });

  it.each([
    [1, PlatformStage.FIRST_STUDENTS],
    [9, PlatformStage.FIRST_STUDENTS],
    [10, PlatformStage.ACTIVE],
    [11, PlatformStage.ACTIVE],
  ])('%i التحاق في ٣٠ يومًا ← %s', (enrollments30, stage) => {
    expect(stageOf({ enrollments30, enrollments90: enrollments30, activity30: enrollments30 })).toBe(stage);
  });

  it.each([
    [39, PlatformStage.ACTIVE],
    [40, PlatformStage.STABLE],
    [200, PlatformStage.STABLE],
  ])('نشطة و%i التحاق في ٩٠ يومًا ← %s', (enrollments90, stage) => {
    expect(stageOf({ enrollments30: 15, enrollments90, activity30: 15 })).toBe(stage);
  });

  it.each([
    [20, 9, PlatformStage.DECLINING],
    [20, 10, PlatformStage.ACTIVE],
    [40, 12, PlatformStage.DECLINING],
    [9, 1, PlatformStage.FIRST_STUDENTS],
    [10, 4, PlatformStage.DECLINING],
  ])('من %i لـ%i التحاق ← %s', (enrollmentsPrev30, enrollments30, stage) => {
    expect(
      stageOf({ enrollmentsPrev30, enrollments30, enrollments90: enrollmentsPrev30 + enrollments30, activity30: enrollments30 }),
    ).toBe(stage);
  });

  it('كل تركيبة بترجّع مرحلة — مفيش فجوة', () => {
    const stages = new Set(Object.values(PlatformStage));
    for (const coursesPublished of [0, 1])
      for (const enrollmentsTotal of [0, 5])
        for (const enrollments30 of [0, 9, 10, 11])
          for (const enrollmentsPrev30 of [0, 10, 30])
            for (const enrollments90 of [0, 39, 40])
              for (const activity30 of [0, 1])
                for (const ageDays of [0, 14])
                  expect(
                    stages.has(
                      stageOf({ coursesPublished, enrollmentsTotal, enrollments30, enrollmentsPrev30, enrollments90, activity30, ageDays }),
                    ),
                  ).toBe(true);
  });
});
