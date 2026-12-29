import Link from 'next/link';
import { submitProofAction } from '@/app/account/orders/actions';
import { CopyValue } from '@/app/account/orders/copy-value';
import { ReceiptInput } from '@/app/account/orders/receipt-input';
import { coversLabel } from '@/lib/commerce';
import { COURSES_SLUG, orderHref } from '@/lib/routes';
import type { OrderViewProps } from './model';

export function OrderDetails({ m, f, order, amount }: OrderViewProps) {
  return (
    <aside className="sc-order__panel sc-order__details" aria-label={m.orders.details}>
      <p className="sc-order__panel-title">{m.orders.details}</p>
      <dl className="sc-order__proof">
        <div>
          <dt>{m.orders.plan}</dt>
          <dd>{order.snapshot.title}</dd>
        </div>
        <div>
          <dt>{m.orders.covers}</dt>
          <dd>{coversLabel(order.snapshot, m)}</dd>
        </div>
        <div>
          <dt>{m.orders.duration}</dt>
          <dd>{m.common.period(order.snapshot.durationDays)}</dd>
        </div>
        <div>
          <dt>{m.orders.method}</dt>
          <dd>{order.method.name}</dd>
        </div>
        <div>
          <dt>{m.orders.code}</dt>
          <dd dir="ltr">{order.code}</dd>
        </div>
        {order.snapshot.couponCode ? (
          <div>
            <dt>{m.orders.coupon}</dt>
            <dd>
              <span dir="ltr">{order.snapshot.couponCode}</span> · −{' '}
              {f.money(order.snapshot.discountMinor, order.snapshot.currency)}
            </dd>
          </div>
        ) : null}
        <div className="sc-order__details-total">
          <dt>{m.orders.amount}</dt>
          <dd>{amount}</dd>
        </div>
      </dl>
    </aside>
  );
}

export function OrderStatus({ m, order, manual, justSent, cancelled }: OrderViewProps) {
  return (
    <>
      {order.status === 'PAID' ? (
        <section className="sc-order__panel sc-order__panel--ok" role="status">
          <p className="sc-order__panel-title">{m.orders.paidTitle}</p>
          <p>{m.orders.paidText}</p>
          <Link href={COURSES_SLUG} className="sc-button">
            {m.orders.startLearning}
          </Link>
        </section>
      ) : null}

      {order.status === 'AWAITING_REVIEW' ? (
        <section className="sc-order__panel" role="status">
          <p className="sc-order__panel-title">{justSent ? m.orders.receivedTitle : m.orders.reviewTitle}</p>
          <p>{m.orders.reviewText}</p>
          {order.proof ? (
            <dl className="sc-order__proof">
              <div>
                <dt>{m.orders.sentFrom}</dt>
                <dd dir="ltr">{order.proof.senderNumber}</dd>
              </div>
              {order.proof.reference ? (
                <div>
                  <dt>{m.orders.reference}</dt>
                  <dd dir="ltr">{order.proof.reference}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </section>
      ) : null}

      {order.status === 'EXPIRED' ? (
        <section className="sc-order__panel" role="status">
          <p className="sc-order__panel-title">{m.orders.expiredTitle}</p>
          <p>{m.orders.expiredText}</p>
        </section>
      ) : null}

      {order.status === 'REFUNDED' ? (
        <section className="sc-order__panel" role="status">
          <p className="sc-order__panel-title">{m.orders.refundedTitle}</p>
          <p>{m.orders.refundedText}</p>
        </section>
      ) : null}

      {order.status === 'PENDING' && !manual ? (
        <section className="sc-order__panel" role="status">
          <p className="sc-order__panel-title">{cancelled ? m.orders.cancelledTitle : m.orders.waitingTitle}</p>
          <p>
            {cancelled ? m.orders.cancelledText : m.orders.waitingText}
          </p>
          <Link href={orderHref(order.code)} className="sc-button">
            {m.orders.refresh}
          </Link>
        </section>
      ) : null}
    </>
  );
}

export function OrderRejection({ m, order, rejectedProofs }: OrderViewProps) {
  return (
    <>
      {order.status === 'REJECTED' && order.rejectionReason ? (
        <p className="sc-auth__error sc-order__wide" role="alert">
          {m.orders.rejected(order.rejectionReason, rejectedProofs)}
        </p>
      ) : null}
    </>
  );
}

export function OrderTransfer({ m, order, instructions }: OrderViewProps) {
  return (
    <section className="sc-order__panel">
      <p className="sc-order__step sc-order__step--method">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={order.method.logo} alt="" aria-hidden="true" width={32} height={32} />
        {m.orders.transferVia(order.method.name)}
      </p>
      <dl className="sc-pay">
        {instructions
          .filter((row) => !row.multiline)
          .map((row) => (
            <div key={row.key}>
              <dt>{row.label}</dt>
              <dd>
                <CopyValue value={row.value} ltr={row.ltr} />
              </dd>
            </div>
          ))}
        <div>
          <dt>{m.orders.amount}</dt>
          <dd>
            <CopyValue value={String(order.snapshot.amountMinor / 100)} />
          </dd>
        </div>
      </dl>
      {instructions
        .filter((row) => row.multiline)
        .map((row) => (
          <p key={row.key} className="sc-pay__note">
            {row.value}
          </p>
        ))}
      {!instructions.length ? (
        <p className="sc-auth__error">{m.orders.methodGone}</p>
      ) : null}
    </section>
  );
}

export function OrderProofForm({ m, f, order, instructions, transferCode, phone, error }: OrderViewProps) {
  return (
    <form action={submitProofAction} className="sc-order__panel sc-proof">
      <input type="hidden" name="code" value={order.code} />
      <p className="sc-order__step">{m.orders.proofStep}</p>

      <div className="sc-proof__fields">
        <label className="sc-field">
          <span>{m.orders.sender}</span>
          <input name="sender" required inputMode="tel" dir="ltr" maxLength={40} defaultValue={phone} />
        </label>
        <label className="sc-field">
          <span>
            {transferCode ? m.orders.transferCode : m.orders.note} <em>{transferCode ? m.orders.fromPaymentDetails : m.orders.optional}</em>
          </span>
          <input
            name="note"
            maxLength={300}
            required={Boolean(transferCode)}
            dir={transferCode ? 'ltr' : undefined}
            autoComplete="off"
            placeholder={transferCode ? m.orders.typeCode : undefined}
          />
        </label>
      </div>

      <ReceiptInput />

      {error ? (
        <p className="sc-auth__error" role="alert">
          {error}
        </p>
      ) : null}

      <button type="submit" className="sc-button" disabled={!instructions.length}>
        {m.orders.submitProof}
      </button>
      <p className="sc-auth__hint sc-proof__hint">
        {m.orders.validUntil(f.dateTime(order.expiresAt))}
      </p>
    </form>
  );
}
