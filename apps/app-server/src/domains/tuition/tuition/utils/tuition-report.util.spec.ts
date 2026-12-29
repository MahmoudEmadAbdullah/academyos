import { changeRatio, collectionRate, monthStart, reportMonths } from './tuition-report.util';

describe('تقرير التحصيل', () => {
  it('بداية الشهر', () => {
    expect(monthStart('2026-11-26')).toBe('2026-11-01');
  });

  it('شهور الفترة مرتّبة ومن غير تكرار', () => {
    expect(reportMonths(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02'])).toEqual(['2026-10', '2026-11']);
    expect(reportMonths([])).toEqual([]);
  });

  it('نسبة التحصيل — من غير مطلوب = null مش صفر، ومقصوصة بين ٠ و١', () => {
    expect(collectionRate(500, 1000)).toBe(0.5);
    expect(collectionRate(0, 0)).toBeNull();
    expect(collectionRate(1200, 1000)).toBe(1);
  });

  it('التغيّر عن الفترة السابقة', () => {
    expect(changeRatio(150, 100)).toBe(0.5);
    expect(changeRatio(50, 100)).toBe(-0.5);
    expect(changeRatio(100, 0)).toBeNull();
  });
});
