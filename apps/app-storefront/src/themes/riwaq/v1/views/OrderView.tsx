import Link from 'next/link';
import { coversLabel } from '@/lib/commerce';
import { ORDERS_SLUG } from '@/lib/routes';
import type { OrderViewProps } from '@/views';
import { OrderDetails, OrderProofForm, OrderRejection, OrderStatus, OrderTransfer } from '@/views/order/OrderParts';
import { Icon } from '../widgets/_icons';
import { AccountShell } from './_account';

export function OrderView(props: OrderViewProps) {
  const { m, f, order, amount, steps, reached, canSubmit, error } = props;

  return (
    <AccountShell m={m} active="orders">
      <Link href={ORDERS_SLUG} className="rwq-back">
        <Icon name="chevron" size={15} />
        {m.orders.title}
      </Link>

      <header className="rwq-ohead" data-status={order.status}>
        <div className="rwq-ohead__top">
          <div>
            <span className="sc-orders__status" data-status={order.status}>
              {m.orders.status[order.status]}
            </span>
            <h1>{order.snapshot.title}</h1>
            <p>
              {coversLabel(order.snapshot, m)}
              {m.common.sep}
              {m.common.period(order.snapshot.durationDays)}
              {m.common.sep}
              {m.orders.order} <span dir="ltr">{order.code}</span>
            </p>
          </div>
          <p className="rwq-ohead__amount">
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
          <ol className="rwq-steps-bar" aria-label={m.orders.stepsLabel}>
            {steps.map((label, index) => (
              <li key={label} data-state={index < reached ? 'done' : index === reached ? 'now' : 'next'} aria-current={index === reached ? 'step' : undefined}>
                <i aria-hidden="true">{index < reached ? <Icon name="check" size={13} /> : f.number(index + 1)}</i>
                {label}
              </li>
            ))}
          </ol>
        ) : null}
      </header>

      {error && !canSubmit ? (
        <p className="sc-order__notice" role="status">
          {error}
        </p>
      ) : null}

      {canSubmit ? (
        <>
          <OrderRejection {...props} />
          <div className="rwq-order__pay">
            <OrderTransfer {...props} />
            <OrderProofForm {...props} />
          </div>
          <OrderDetails {...props} />
        </>
      ) : (
        <div className="rwq-order__pay">
          <OrderStatus {...props} />
          <OrderDetails {...props} />
        </div>
      )}
    </AccountShell>
  );
}
