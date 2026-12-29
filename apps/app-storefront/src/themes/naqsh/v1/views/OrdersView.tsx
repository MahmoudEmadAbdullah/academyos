import Link from 'next/link';
import { coversLabel, type StoreOrder } from '@/lib/commerce';
import { COURSES_SLUG, orderHref } from '@/lib/routes';
import type { OrdersViewProps } from '@/views';
import { AcctShell } from './_shell';

export function OrdersView(props: OrdersViewProps) {
  return (
    <AcctShell m={props.m} active="orders">
      <Content {...props} />
    </AcctShell>
  );
}

function Content({ m, f, orders, todo, rest }: OrdersViewProps) {
  return (
    <div className="nqs-container nqs-orders">
      <header className="nqs-orders__head">
        <div>
          <Link href="/account" className="nqs-orders__back">
            <span aria-hidden="true">→</span> {m.orders.backToAccount}
          </Link>
          <h1>{m.orders.title}</h1>
          <p>
            {orders.length
              ? m.orders.count(orders.length, todo.length)
              : m.orders.intro}
          </p>
        </div>
        <Link href={COURSES_SLUG} className="nqs-btn nqs-btn--ghost">
          {m.orders.browse}
        </Link>
      </header>

      {!orders.length ? (
        <div className="nqs-me__empty">
          <p>{m.orders.empty}</p>
          <Link href={COURSES_SLUG} className="nqs-btn nqs-btn--primary">
            {m.orders.browse}
          </Link>
        </div>
      ) : null}

      {todo.length ? (
        <section aria-labelledby="todo-title">
          <h2 id="todo-title" className="nqs-orders__title">
            {m.orders.todo}
          </h2>
          <ul className="nqs-orders__todo">
            {todo.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="nqs-orders__card">
                  <Mark order={order} />
                  <span className="nqs-orders__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      {coversLabel(order.snapshot, m)}{m.common.sep}{m.common.period(order.snapshot.durationDays)}
                    </small>
                    <span className="sc-orders__status" data-status={order.status}>
                      {m.orders.status[order.status]}
                    </span>
                  </span>
                  <span className="nqs-orders__pay">
                    <strong>{f.money(order.snapshot.amountMinor, order.snapshot.currency)}</strong>
                    <span className="nqs-btn nqs-btn--primary nqs-btn--sm">{m.orders.action[order.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {rest.length ? (
        <section aria-labelledby="rest-title">
          <h2 id="rest-title" className={todo.length ? 'nqs-orders__title' : 'sc-visually-hidden'}>
            {todo.length ? m.orders.rest : m.orders.all}
          </h2>
          <ul className="nqs-orders__ledger">
            {rest.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="nqs-orders__line">
                  <Mark order={order} />
                  <span className="nqs-orders__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      {coversLabel(order.snapshot, m)}{m.common.sep}{m.common.period(order.snapshot.durationDays)}
                    </small>
                  </span>
                  <span className="nqs-orders__meta">
                    <span dir="ltr">{order.code}</span>
                    <span>{f.date(order.createdAt)}</span>
                  </span>
                  <span className="sc-orders__status" data-status={order.status}>
                    {m.orders.status[order.status]}
                  </span>
                  <strong>{f.money(order.snapshot.amountMinor, order.snapshot.currency)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Mark({ order }: { order: StoreOrder }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img className="nqs-orders__mark" src={order.method.logo} alt="" aria-hidden="true" width={44} height={44} />;
}
