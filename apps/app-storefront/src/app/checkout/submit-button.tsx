'use client';

import { useFormStatus } from 'react-dom';
import { useI18n } from '@/lib/i18n/client';

export function SubmitButton({ amount, disabled }: { amount: string; disabled: boolean }) {
  const { pending } = useFormStatus();
  const { m } = useI18n();

  return (
    <button type="submit" className="sc-button sc-checkout__submit" disabled={disabled || pending} aria-busy={pending}>
      {pending ? (
        <>
          <span className="sc-spinner" aria-hidden="true" />
          {m.checkout.wait}
        </>
      ) : (
        <>
          <span className="sc-checkout__cta sc-checkout__cta--gateway">{m.checkout.pay(amount)}</span>
          <span className="sc-checkout__cta sc-checkout__cta--manual">{m.checkout.toTransfer(amount)}</span>
        </>
      )}
    </button>
  );
}
