import { adminSubscriptionState, daysLeft, subscriptionFilterQuery } from './subscription-state.util';

const NOW = new Date('2026-10-12T12:00:00Z');
const inDays = (days: number) => new Date(NOW.getTime() + days * 86_400_000);

describe('admin subscription state', () => {
  it('مدفوع ساري · تجربة سارية · منتهي من التاريخ', () => {
    expect(adminSubscriptionState({ period: 'monthly', endsAt: inDays(10) }, NOW)).toBe('paid');
    expect(adminSubscriptionState({ period: null, endsAt: inDays(3) }, NOW)).toBe('trial');
    expect(adminSubscriptionState({ period: 'yearly', endsAt: inDays(-1) }, NOW)).toBe('expired');
    expect(adminSubscriptionState({ period: null, endsAt: NOW }, NOW)).toBe('expired');
  });

  it('الأيام الباقية مقرّبة لفوق، وصفر للمنتهي', () => {
    expect(daysLeft(inDays(0.2), NOW)).toBe(1);
    expect(daysLeft(inDays(7), NOW)).toBe(7);
    expect(daysLeft(inDays(-3), NOW)).toBe(0);
  });

  it('شرط كل فلتر مطابق لتعريف الحالة', () => {
    expect(subscriptionFilterQuery('paid', NOW)).toMatchObject({ period: { $ne: null }, endsAt: { $gt: NOW } });
    expect(subscriptionFilterQuery('trial', NOW)).toMatchObject({ period: null, endsAt: { $gt: NOW } });
    expect(subscriptionFilterQuery('expired', NOW)).toMatchObject({ endsAt: { $lte: NOW } });
    expect(subscriptionFilterQuery('expiring', NOW)).toMatchObject({ period: { $ne: null }, endsAt: { $gt: NOW, $lte: inDays(7) } });
  });

  it('كل الفلاتر على الصفوف الجارية بس — المستبدَل تاريخ', () => {
    for (const filter of ['paid', 'trial', 'expired', 'expiring', null] as const) {
      expect(subscriptionFilterQuery(filter, NOW)).toHaveProperty('status.$in', ['trialing', 'active']);
    }
  });
});
