import { blogPerformance, blogPeriodDays } from './blog-analytics.util';
import { AnalyticsPeriod } from '@academyos/enums';

const now = new Date('2026-10-28T10:00:00Z');

describe('blogPeriodDays', () => {
  it('آخر ٧ أيام والنهارده آخرها', () => {
    const { days, previousDays } = blogPeriodDays(AnalyticsPeriod.LAST_7_DAYS, now);
    expect(days).toHaveLength(7);
    expect(days[6]).toBe('2026-10-28');
    expect(days[0]).toBe('2026-10-22');
    expect(previousDays[6]).toBe('2026-10-21');
  });

  it('من أول الشهر', () => {
    const { days } = blogPeriodDays(AnalyticsPeriod.MONTH_TO_DATE, now);
    expect(days[0]).toBe('2026-10-01');
    expect(days).toHaveLength(28);
  });

  it('من أول السنة', () => {
    const { days } = blogPeriodDays(AnalyticsPeriod.YEAR_TO_DATE, now);
    expect(days[0]).toBe('2026-01-01');
    expect(days[days.length - 1]).toBe('2026-10-28');
  });

  it('اليوم بتوقيت القاهرة مش UTC', () => {
    const { days } = blogPeriodDays(AnalyticsPeriod.LAST_7_DAYS, new Date('2026-10-28T23:30:00Z'));
    expect(days[6]).toBe('2026-10-29');
  });
});

describe('blogPerformance', () => {
  const meta = [
    { id: 'a', title: 'أ', slug: 'a', publishedAt: new Date('2026-10-01'), deleted: false },
    { id: 'b', title: 'ب', slug: 'b', publishedAt: new Date('2026-10-02'), deleted: false },
    { id: 'c', title: 'ج', slug: 'c', publishedAt: new Date('2026-09-01'), deleted: true },
  ];

  it('الطلبات قبل المشاهدات، والتحويل لكل ١٠٠ مشاهدة', () => {
    const rows = blogPerformance(
      [
        { post: 'a', views: 500 },
        { post: 'b', views: 40 },
      ],
      [{ post: 'b', orders: 2, revenueMinor: 90000 }],
      meta,
      10,
    );
    expect(rows.map((row) => row.id)).toEqual(['b', 'a']);
    expect(rows[0]).toMatchObject({ orders: 2, revenueMinor: 90000, conversion: 5 });
    expect(rows[1]).toMatchObject({ orders: 0, conversion: 0 });
  });

  it('مقالة جابت طلبًا من غير مشاهدة في الفترة بتظهر، والتحويل null', () => {
    const rows = blogPerformance([], [{ post: 'c', orders: 1, revenueMinor: 100 }], meta, 10);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id: 'c', deleted: true, conversion: null });
  });

  it('معرّف مش في المقالات بيتشال، وسقف الطول', () => {
    expect(blogPerformance([{ post: 'zzz', views: 9 }], [], meta, 10)).toEqual([]);
    expect(blogPerformance([{ post: 'a', views: 1 }, { post: 'b', views: 2 }], [], meta, 1)).toHaveLength(1);
  });
});
