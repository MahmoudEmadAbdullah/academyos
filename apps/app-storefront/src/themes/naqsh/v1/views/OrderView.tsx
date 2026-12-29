import Link from 'next/link';
import { coversLabel } from '@/lib/commerce';
import { ORDERS_SLUG } from '@/lib/routes';
import type { OrderViewProps } from '@/views';
import { OrderDetails, OrderProofForm, OrderRejection, OrderStatus, OrderTransfer } from '@/views/order/OrderParts';
import { AcctShell } from './_shell';

export function OrderView(props: OrderViewProps) {
  return (
    <AcctShell m={props.m} active="orders">
      <Content {...props} />
    </AcctShell>
  );
}

function Content(props: OrderViewProps) {
  const { m, f, order, amount, steps, reached, canSubmit, error } = props;

  return (
    <div className="nqs-order">
      <header className="nqs-order__hero" data-status={order.status}>
        <div className="nqs-container">
          <Link href={ORDERS_SLUG} className="nqs-orders__back">
            <span aria-hidden="true">→</span> {m.orders.title}
          </Link>

          <div className="nqs-order__top">
            <div>
              <span className="sc-orders__status" data-status={order.status}>
                {m.orders.status[order.status]}
              </span>
              <h1>{order.snapshot.title}</h1>
              <p>
                {coversLabel(order.snapshot, m)}{m.common.sep}{m.common.period(order.snapshot.durationDays)}{m.common.sep}{m.orders.order}{' '}
                <span dir="ltr">{order.code}</span>
              </p>
            </div>

            <p className="nqs-order__amount">
              <span>{m.orders.total}</span>
              <b>{amount}</b>
              {order.snapshot.couponCode ? (
                <small>
                  {m.orders.afterCoupon(f.money(order.snapshot.discountMinor, order.snapshot.currency))}{' '}
                  <span dir="ltr">{order.snapshot.couponCode}</span>
                </small>
              ) : null}
            </p>
          </div>

          {reached >= 0 ? (
            <ol className="nqs-checkout__steps nqs-order__steps" aria-label={m.orders.stepsLabel}>
              {steps.map((label, index) => (
                <li
                  key={label}
                  data-state={index < reached ? 'done' : index === reached ? 'now' : 'next'}
                  aria-current={index === reached ? 'step' : undefined}
                >
                  <i aria-hidden="true">{index < reached ? '✓' : f.number(index + 1)}</i>
                  {label}
                </li>
              ))}
            </ol>
          ) : null}
        </div>
      </header>

      <div className="nqs-container nqs-order__body">
        {error && !canSubmit ? (
          <p className="sc-order__notice" role="status">
            {error}
          </p>
        ) : null}

        {canSubmit ? (
          <>
            <OrderRejection {...props} />
            <div className="nqs-order__pay">
              <OrderTransfer {...props} />
              <OrderProofForm {...props} />
            </div>
            <OrderDetails {...props} />
          </>
        ) : (
          <div className="nqs-order__pay">
            <OrderStatus {...props} />
            <OrderDetails {...props} />
          </div>
        )}
      </div>
    </div>
  );
}
