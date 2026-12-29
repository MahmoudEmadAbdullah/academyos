import { NOTIFICATION_TYPES } from 'src/shared/constants';
import { NOTIFICATION_GROUP_TYPES } from 'src/shared/constants';
import { cleanNotificationParams, renderNotification, renderStored, safeNotificationLink } from './notification-catalog';
import { NotificationType } from '@academyos/enums';

const SAMPLE = { code: 'X7K2', title: 'كورس الفيزياء', course: 'الفيزياء', rating: 4, exam: 'الشهر الأول', count: 3, daysLeft: 3, trial: false, reason: 'المبلغ ناقص' };

describe('notification catalog', () => {
  const types = Object.values(NotificationType);

  it('every type has a definition', () => {
    for (const type of types) expect(NOTIFICATION_TYPES[type]).toBeDefined();
  });

  it.each(types)('%s renders in both languages', (type) => {
    for (const locale of ['ar', 'en'] as const) {
      const text = renderNotification(type, SAMPLE, locale);
      expect(text.title.trim()).not.toBe('');
      expect(text.body.trim()).not.toBe('');
      expect(`${text.title}${text.body}`).not.toMatch(/\$\{|undefined|NaN/);
    }
  });

  it('adds the rejection reason only when there is one', () => {
    expect(renderNotification(NotificationType.STUDENT_ORDER_REJECTED, { code: 'X' }, 'ar').body).not.toContain('السبب');
    expect(renderNotification(NotificationType.STUDENT_ORDER_REJECTED, { code: 'X', reason: 'ناقص' }, 'ar').body).toContain('السبب: ناقص.');
  });

  it.each([...NOTIFICATION_GROUP_TYPES])('%s has a grouped form with the count', (type) => {
    const one = renderStored({ type, params: SAMPLE, count: 1 }, 'ar');
    const five = renderStored({ type, params: SAMPLE, count: 5 }, 'ar');
    expect(five.title).not.toBe(one.title);
    expect(five.body).toContain('٥');
    expect(renderStored({ type, params: SAMPLE, count: 5 }, 'en').body).toContain('5');
  });

  it('formats wallet amounts as money', () => {
    expect(renderNotification(NotificationType.ACCOUNT_TOPUP_APPROVED, { amountMinor: 25000 }, 'en').body).toContain('250');
    expect(renderNotification(NotificationType.ACCOUNT_TOPUP_APPROVED, { amountMinor: 25000, subscribed: true }, 'ar').body).toContain('تفعيل الباقة');
  });

  it('names the plan, its period and end date when a payment activated it', () => {
    const params = { amountMinor: 1300405, paidMinor: 1336466, subscribed: true, plan: 'صرح', planEn: 'Sarh', period: 'yearly', platform: 'أكاديمية النور', until: '2027-10-26T19:34:33.000Z' };
    const ar = renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, params, 'ar');
    expect(ar.title).toBe('تمّ تفعيل باقة «صرح»');
    expect(ar.body).toContain('منصّة «أكاديمية النور» على باقة «صرح» باشتراك سنوي يسري حتى ٢٦ أكتوبر ٢٠٢٧');
    expect(ar.body).toContain('١٣٬٣٦٤٫٦٦');
    expect(ar.body).not.toMatch(/\.\.$/);
    const en = renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, params, 'en');
    expect(en.title).toBe('Sarh plan is active');
    expect(en.body).toContain('billed yearly, valid until October 26, 2027');
  });

  it('names the plan that was not activated, and keeps the old wording for older rows', () => {
    const missed = renderNotification(
      NotificationType.ACCOUNT_PAYMENT_PAID,
      { amountMinor: 1000, subscribed: false, plan: 'صرح', period: 'yearly', issue: 'المبلغ محفوظ في محفظتك.' },
      'ar',
    );
    expect(missed.body).toContain('ولم تُفعَّل باقة «صرح» (سنوي). المبلغ محفوظ في محفظتك.');
    expect(renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, { amountMinor: 1000, subscribed: true }, 'ar').body).toContain('تفعيل الباقة التي طلبتها');
  });

  it('names the pack and the platform when a payment bought credits', () => {
    const params = { amountMinor: 18900, paidMinor: 19820, pack: '6,000 كريدت أطلس', packEn: '6,000 Atlas credits', credits: 6000, platform: 'أكاديمية النور', packAdded: true };
    const ar = renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, params, 'ar');
    expect(ar.title).toBe('تمّت إضافة «6,000 كريدت أطلس»');
    expect(ar.body).toContain('رصيد منصّة «أكاديمية النور»');
    expect(renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, params, 'en').title).toBe('“6,000 Atlas credits” added');
    const missed = renderNotification(NotificationType.ACCOUNT_PAYMENT_PAID, { ...params, packAdded: false, issue: 'المبلغ محفوظ في محفظتك.' }, 'ar');
    expect(missed.body).toContain('ولم تُضَف «6,000 كريدت أطلس». المبلغ محفوظ في محفظتك.');
  });

  it('uses the locale digits', () => {
    expect(renderNotification(NotificationType.REVIEW_PENDING, SAMPLE, 'ar').body).toContain('٤');
    expect(renderNotification(NotificationType.REVIEW_PENDING, SAMPLE, 'en').body).toContain('4 out of 5');
  });

  it('says tomorrow for the last day, and the trial wording for a trial', () => {
    const tomorrow = renderNotification(NotificationType.SUBSCRIPTION_EXPIRING, { daysLeft: 1, trial: true }, 'ar');
    expect(tomorrow.body).toContain('غدًا');
    expect(tomorrow.title).toContain('التجربة');
    expect(renderNotification(NotificationType.SUBSCRIPTION_EXPIRING, { daysLeft: 3, trial: false }, 'en').body).toContain('in 3 days');
  });

  it('keeps only safe internal links', () => {
    expect(safeNotificationLink('/payments/review')).toBe('/payments/review');
    expect(safeNotificationLink('/exams/6714c0f2e1a?tab=grading')).toBe('/exams/6714c0f2e1a?tab=grading');
    for (const bad of ['//evil.com', 'https://evil.com', 'javascript:alert(1)', 'payments', '/../admin', '/a b', '', null, undefined]) {
      expect(safeNotificationLink(bad)).toBeNull();
    }
  });

  it('keeps scalar params only, trimmed and capped', () => {
    const clean = cleanNotificationParams({ title: `  ${'x'.repeat(200)}  `, count: 2, ok: true, nope: undefined, bad: NaN });
    expect(clean.title).toHaveLength(120);
    expect(clean).toEqual({ title: 'x'.repeat(120), count: 2, ok: true });
    expect(cleanNotificationParams({ nested: { a: 1 } } as never)).toEqual({});
  });
});
