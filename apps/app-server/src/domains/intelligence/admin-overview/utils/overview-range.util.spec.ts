import { OVERVIEW_DEFAULT_DAYS, OVERVIEW_MAX_DAYS, cairoDay, fillSeries, resolveOverviewRange, startOfCairoDay } from './overview-range.util';

const NOW = new Date('2026-10-12T10:00:00Z');

describe('overview range', () => {
  it('الافتراضي: آخر الأيام لحد النهارده بتوقيت القاهرة', () => {
    const range = resolveOverviewRange(null, null, NOW);
    expect(range.days).toHaveLength(OVERVIEW_DEFAULT_DAYS);
    expect(range.days.at(-1)).toBe('2026-10-12');
  });

  it('فترة صريحة شاملة الطرفين، وسابقتها بنفس الطول وملاصقة لها', () => {
    const range = resolveOverviewRange('2026-10-01', '2026-10-12', NOW);
    expect(range.days[0]).toBe('2026-10-01');
    expect(range.days).toHaveLength(12);
    expect(range.previousDays).toHaveLength(12);
    expect(range.previousDays[0]).toBe('2026-09-19');
    expect(range.previousDays.at(-1)).toBe('2026-09-30');
  });

  it('نهاية في المستقبل بتتقصّ على النهارده', () => {
    expect(resolveOverviewRange('2026-10-10', '2026-12-01', NOW).days.at(-1)).toBe('2026-10-12');
  });

  it('فترة مقلوبة أو مدخل تالف ← الافتراضي', () => {
    expect(resolveOverviewRange('2026-10-12', '2026-10-01', NOW).days).toHaveLength(OVERVIEW_DEFAULT_DAYS);
    expect(resolveOverviewRange('not-a-date', "2026-10-12'; drop", NOW).days.at(-1)).toBe('2026-10-12');
  });

  it('أطول من السقف بتتقصّ من البداية', () => {
    const range = resolveOverviewRange('2020-01-01', '2026-10-12', NOW);
    expect(range.days).toHaveLength(OVERVIEW_MAX_DAYS);
    expect(range.days.at(-1)).toBe('2026-10-12');
  });

  it('اليوم بيبدأ عند منتصف ليل القاهرة مش UTC', () => {
    const start = startOfCairoDay('2026-10-12');
    expect(cairoDay(start)).toBe('2026-10-12');
    expect(cairoDay(new Date(start.getTime() - 1))).toBe('2026-10-11');
  });

  it('اليوم اللي مالوش صفّ قيمته صفر', () => {
    expect(fillSeries(['2026-10-01', '2026-10-02', '2026-10-03'], [{ _id: '2026-10-02', value: 5 }])).toEqual([0, 5, 0]);
  });
});
