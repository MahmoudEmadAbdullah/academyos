import { QuoteCurrent, QuotePlan, addMonths, quoteSubscription } from './quote-subscription.util';
import { QuoteKind, SubscriptionPeriod } from '@academyos/enums';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const NOW = day('2026-10-16');

const nawa: QuotePlan = { key: 'nawa', order: 1, prices: { monthly: 39900, quarterly: 108000, yearly: 383000 } };
const kayan: QuotePlan = { key: 'kayan', order: 2, prices: { monthly: 99900, quarterly: 270000, yearly: 959000 } };

const onNawa: QuoteCurrent = {
  planKey: 'nawa',
  planOrder: 1,
  priceMinor: 39900,
  startsAt: day('2026-10-01'),
  endsAt: day('2026-10-31'),
};
const onKayan: QuoteCurrent = { ...onNawa, planKey: 'kayan', planOrder: 2, priceMinor: 99900 };

const quote = (plan: QuotePlan, period: SubscriptionPeriod, current: QuoteCurrent | null) =>
  quoteSubscription({ now: NOW, plan, period, current });

describe('quoteSubscription', () => {
  it('من غير اشتراك مدفوع: الثمن كامل ويبدأ دلوقتي', () => {
    const result = quote(kayan, SubscriptionPeriod.MONTHLY, null);
    expect(result).toMatchObject({ kind: QuoteKind.NEW, priceMinor: 99900, creditMinor: 0, totalMinor: 99900 });
    expect(result.startsAt).toEqual(NOW);
    expect(result.endsAt).toEqual(day('2026-11-16'));
  });

  it('السعر من الفترة صراحةً — مش الشهري مضروبًا', () => {
    expect(quote(nawa, SubscriptionPeriod.QUARTERLY, null).totalMinor).toBe(108000);
    expect(quote(nawa, SubscriptionPeriod.YEARLY, null).endsAt).toEqual(day('2027-10-16'));
  });

  it('اشتراك منتهي بيتعامل كأنه مش موجود', () => {
    const expired = { ...onNawa, endsAt: day('2026-10-10') };
    expect(quote(kayan, SubscriptionPeriod.MONTHLY, expired).kind).toBe(QuoteKind.NEW);
  });

  it('ترقية: رصيد نص الشهر الباقي بيتطرح، ويبدأ دلوقتي', () => {
    const result = quote(kayan, SubscriptionPeriod.MONTHLY, onNawa);
    expect(result.kind).toBe(QuoteKind.UPGRADE);
    expect(result.creditMinor).toBe(19950);
    expect(result.totalMinor).toBe(99900 - 19950);
    expect(result.startsAt).toEqual(NOW);
  });

  it('نفس الباقة بفترة أطول: تجديد برصيد الباقي', () => {
    const result = quote(nawa, SubscriptionPeriod.YEARLY, onNawa);
    expect(result.kind).toBe(QuoteKind.RENEW);
    expect(result.totalMinor).toBe(383000 - 19950);
  });

  it('نزول: بيتأجّل لنهاية الفترة ومفيش خصم دلوقتي', () => {
    const result = quote(nawa, SubscriptionPeriod.MONTHLY, onKayan);
    expect(result).toMatchObject({ kind: QuoteKind.SCHEDULED, totalMinor: 0, creditMinor: 0, priceMinor: 39900 });
    expect(result.startsAt).toEqual(day('2026-10-31'));
    expect(result.endsAt).toEqual(day('2026-11-30'));
  });

  it('رصيد أكبر من الثمن (سنوي ← شهري لنفس الباقة): بيتأجّل بدل ما الرصيد يضيع', () => {
    const yearly: QuoteCurrent = {
      planKey: 'nawa',
      planOrder: 1,
      priceMinor: 383000,
      startsAt: day('2026-10-01'),
      endsAt: day('2027-10-01'),
    };
    expect(quote(nawa, SubscriptionPeriod.MONTHLY, yearly).kind).toBe(QuoteKind.SCHEDULED);
  });

  it('الرصيد بيتقرّب لتحت ومابيعدّيش المدفوع', () => {
    const odd = { ...onNawa, priceMinor: 100, startsAt: day('2026-10-01'), endsAt: day('2026-10-04') };
    const result = quoteSubscription({ now: day('2026-10-02'), plan: kayan, period: SubscriptionPeriod.MONTHLY, current: odd });
    expect(result.creditMinor).toBe(66);
  });

  describe('creditAt — الرصيد من لحظة ما المالك شاف السعر', () => {
    const seen = quote(kayan, SubscriptionPeriod.MONTHLY, onNawa);
    const later = new Date(NOW.getTime() + 60_000);

    it('بعد دقيقة من غيره: المطلوب زاد قروش — ده اللي كان بيرفض النقص المدفوع بالظبط', () => {
      const activated = quoteSubscription({ now: later, plan: kayan, period: SubscriptionPeriod.MONTHLY, current: onNawa });
      expect(activated.totalMinor).toBeGreaterThan(seen.totalMinor);
    });

    it('معاه: نفس المطلوب اللي اتشاف، والبداية دلوقتي', () => {
      const activated = quoteSubscription({ now: later, creditAt: NOW, plan: kayan, period: SubscriptionPeriod.MONTHLY, current: onNawa });
      expect(activated.totalMinor).toBe(seen.totalMinor);
      expect(activated.startsAt).toEqual(later);
    });

    it('اشتراك بدأ بعد ما السعر اتشاف ← الرصيد من دلوقتي (ده مش اللي اتسعّر عليه)', () => {
      const newer = { ...onNawa, startsAt: day('2026-10-15') };
      const withOld = quoteSubscription({ now: later, creditAt: day('2026-10-10'), plan: kayan, period: SubscriptionPeriod.MONTHLY, current: newer });
      const plain = quoteSubscription({ now: later, plan: kayan, period: SubscriptionPeriod.MONTHLY, current: newer });
      expect(withOld.creditMinor).toBe(plain.creditMinor);
    });

    it('لحظة في المستقبل مابتزوّدش رصيد', () => {
      const future = quoteSubscription({ now: NOW, creditAt: day('2026-10-20'), plan: kayan, period: SubscriptionPeriod.MONTHLY, current: onNawa });
      expect(future.creditMinor).toBe(seen.creditMinor);
    });
  });
});

describe('addMonths', () => {
  it.each([
    ['2026-01-31', 1, '2026-02-28'],
    ['2028-01-31', 1, '2028-02-29'],
    ['2026-10-16', 3, '2027-01-16'],
    ['2026-10-16', 12, '2027-10-16'],
    ['2026-08-31', 1, '2026-09-30'],
  ])('%s + %i شهر = %s', (from, months, expected) => {
    expect(addMonths(day(from), months)).toEqual(day(expected));
  });
});
