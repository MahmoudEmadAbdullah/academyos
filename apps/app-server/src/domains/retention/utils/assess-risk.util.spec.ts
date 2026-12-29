import { assessRisk } from './assess-risk.util';
import { RiskLevel, RiskReason } from '@academyos/enums';

const now = new Date('2026-10-08T12:00:00Z');
const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000);
const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);

describe('assessRisk', () => {
  it.each([
    ['نشط ومن غير نهاية', { accessSince: daysAgo(60), endsAt: null, lastActivityAt: daysAgo(2) }],
    ['ستّ أيام من غير نشاط — لسه تحت الحدّ', { accessSince: daysAgo(60), endsAt: null, lastActivityAt: daysAgo(6) }],
    ['واخد الوصول من يومين ومافتحش', { accessSince: daysAgo(2), endsAt: null, lastActivityAt: null }],
    ['نشط واشتراكه بيخلص بعد شهر', { accessSince: daysAgo(60), endsAt: inDays(30), lastActivityAt: daysAgo(1) }],
  ])('%s ← مش في القايمة', (_label, input) => {
    expect(assessRisk({ now, ...input })).toBeNull();
  });

  it('وقف أسبوعًا ← متوسّط', () => {
    expect(assessRisk({ now, accessSince: daysAgo(60), endsAt: null, lastActivityAt: daysAgo(7) })).toEqual({
      reasons: [RiskReason.INACTIVE],
      level: RiskLevel.MEDIUM,
      daysInactive: 7,
      daysLeft: null,
    });
  });

  it('وقف أسبوعين ← عالي', () => {
    const risk = assessRisk({ now, accessSince: daysAgo(60), endsAt: null, lastActivityAt: daysAgo(14) });
    expect(risk?.level).toBe(RiskLevel.HIGH);
  });

  it('مابدأش من تلات أيام ← متوسّط، والأيام من أول الوصول', () => {
    expect(assessRisk({ now, accessSince: daysAgo(3), endsAt: null, lastActivityAt: null })).toMatchObject({
      reasons: [RiskReason.NEVER_STARTED],
      level: RiskLevel.MEDIUM,
      daysInactive: 3,
    });
  });

  it('نشط واشتراكه بيخلص قريب ← متوسّط: تذكير تجديد مش إنقاذ', () => {
    expect(assessRisk({ now, accessSince: daysAgo(25), endsAt: inDays(3), lastActivityAt: daysAgo(1) })).toMatchObject({
      reasons: [RiskReason.EXPIRING],
      level: RiskLevel.MEDIUM,
      daysLeft: 3,
    });
  });

  it('واقف واشتراكه بيخلص قريب ← عالي حتى قبل الأسبوعين', () => {
    expect(assessRisk({ now, accessSince: daysAgo(25), endsAt: inDays(5), lastActivityAt: daysAgo(8) })).toMatchObject({
      reasons: [RiskReason.INACTIVE, RiskReason.EXPIRING],
      level: RiskLevel.HIGH,
    });
  });
});
