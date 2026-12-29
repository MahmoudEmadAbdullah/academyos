import { PAYABLE_STATUSES, decidePaymentEvent } from './payment-event.util';
import { PaymentEventOutcome, PaymentStatus } from '@academyos/enums';

const payment = (status: PaymentStatus) => ({ status, totalMinor: 51_675, currency: 'EGP' });
const paid = { status: 'paid' as const, totalMinor: 51_675, currency: 'egp' };
const failed = { status: 'failed' as const, totalMinor: 51_675, currency: 'EGP' };

describe('decidePaymentEvent', () => {
  it('marks a pending payment paid', () => {
    expect(decidePaymentEvent(payment(PaymentStatus.PENDING), paid)).toEqual({ action: 'mark_paid' });
  });

  it('accepts a late success after expiry, failure or cancel', () => {
    for (const status of [PaymentStatus.EXPIRED, PaymentStatus.FAILED, PaymentStatus.CANCELLED]) {
      expect(decidePaymentEvent(payment(status), paid)).toEqual({ action: 'mark_paid' });
    }
  });

  it('never pays twice', () => {
    expect(decidePaymentEvent(payment(PaymentStatus.PAID), paid)).toEqual({ action: 'none', outcome: PaymentEventOutcome.DUPLICATE });
    expect(decidePaymentEvent(payment(PaymentStatus.REFUNDED), paid)).toEqual({ action: 'none', outcome: PaymentEventOutcome.DUPLICATE });
  });

  it('refuses a different amount or currency', () => {
    expect(decidePaymentEvent(payment(PaymentStatus.PENDING), { ...paid, totalMinor: 100 })).toEqual({
      action: 'none',
      outcome: PaymentEventOutcome.AMOUNT_MISMATCH,
    });
    expect(decidePaymentEvent(payment(PaymentStatus.PENDING), { ...paid, currency: 'USD' })).toEqual({
      action: 'none',
      outcome: PaymentEventOutcome.AMOUNT_MISMATCH,
    });
  });

  it('marks only a pending payment failed', () => {
    expect(decidePaymentEvent(payment(PaymentStatus.PENDING), failed)).toEqual({ action: 'mark_failed' });
    expect(decidePaymentEvent(payment(PaymentStatus.FAILED), failed)).toEqual({ action: 'none', outcome: PaymentEventOutcome.DUPLICATE });
    expect(decidePaymentEvent(payment(PaymentStatus.PAID), failed)).toEqual({ action: 'none', outcome: PaymentEventOutcome.IGNORED });
  });

  it('ignores a pending event', () => {
    expect(decidePaymentEvent(payment(PaymentStatus.PENDING), { ...paid, status: 'pending' })).toEqual({
      action: 'none',
      outcome: PaymentEventOutcome.IGNORED,
    });
  });

  it('keeps the update filter in step with the decision', () => {
    for (const status of Object.values(PaymentStatus)) {
      const decision = decidePaymentEvent(payment(status), paid);
      expect(decision.action === 'mark_paid').toBe(PAYABLE_STATUSES.includes(status));
    }
  });
});
