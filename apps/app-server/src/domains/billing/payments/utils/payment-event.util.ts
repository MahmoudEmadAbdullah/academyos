import { PaymentEventOutcome, PaymentStatus } from '@academyos/enums';

export type PaymentEventDecision =
  | { action: 'mark_paid' }
  | { action: 'mark_failed' }
  | { action: 'none'; outcome: PaymentEventOutcome };

export function decidePaymentEvent(
  payment: { status: PaymentStatus; totalMinor: number; currency: string },
  event: { status: 'paid' | 'failed' | 'pending'; totalMinor: number; currency: string },
): PaymentEventDecision {
  const settled = payment.status === PaymentStatus.PAID || payment.status === PaymentStatus.REFUNDED;

  if (event.status === 'pending') return { action: 'none', outcome: PaymentEventOutcome.IGNORED };

  if (event.status === 'paid') {
    if (settled) return { action: 'none', outcome: PaymentEventOutcome.DUPLICATE };
    const sameAmount = event.totalMinor === payment.totalMinor;
    const sameCurrency = event.currency.toUpperCase() === payment.currency.toUpperCase();
    if (!sameAmount || !sameCurrency) return { action: 'none', outcome: PaymentEventOutcome.AMOUNT_MISMATCH };
    return { action: 'mark_paid' };
  }

  if (payment.status === PaymentStatus.PENDING) return { action: 'mark_failed' };
  return { action: 'none', outcome: settled ? PaymentEventOutcome.IGNORED : PaymentEventOutcome.DUPLICATE };
}

export const PAYABLE_STATUSES = [PaymentStatus.PENDING, PaymentStatus.FAILED, PaymentStatus.EXPIRED, PaymentStatus.CANCELLED];
