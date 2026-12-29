import Link from 'next/link';
import { coversLabel, type StoreOrder } from '@/lib/commerce';
import { COURSES_SLUG, orderHref } from '@/lib/routes';
import type { OrdersViewProps } from '@/views';

export function OrdersView({ m, f, orders, todo, rest }: OrdersViewProps) {
  return (
    <div className="atr-container atr-orders">
      <header className="atr-orders__head">
        <div>
          <Link href="/account" className="atr-orders__back">
            <span aria-hidden="true">→</span> {m.orders.backToAccount}
          </Link>
          <h1>{m.orders.title}</h1>
          <p>
            {orders.length
              ? m.orders.count(orders.length, todo.length)
              : m.orders.intro}
          </p>
        </div>
        <Link href={COURSES_SLUG} className="atr-btn atr-btn--ghost">
          {m.orders.browse}
        </Link>
      </header>

      {!orders.length ? (
        <div className="atr-me__empty">
          <p>{m.orders.empty}</p>
          <Link href={COURSES_SLUG} className="atr-btn atr-btn--primary">
            {m.orders.browse}
          </Link>
        </div>
      ) : null}

      {todo.length ? (
        <section aria-labelledby="todo-title">
          <h2 id="todo-title" className="atr-orders__title">
            {m.orders.todo}
          </h2>
          <ul className="atr-orders__todo">
            {todo.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="atr-orders__card">
                  <Mark order={order} />
                  <span className="atr-orders__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      {coversLabel(order.snapshot, m)}{m.common.sep}{m.common.period(order.snapshot.durationDays)}
                    </small>
                    <span className="sc-orders__status" data-status={order.status}>
                      {m.orders.status[order.status]}
                    </span>
                  </span>
                  <span className="atr-orders__pay">
                    <strong>{f.money(order.snapshot.amountMinor, order.snapshot.currency)}</strong>
                    <span className="atr-btn atr-btn--primary atr-btn--sm">{m.orders.action[order.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {rest.length ? (
        <section aria-labelledby="rest-title">
          <h2 id="rest-title" className={todo.length ? 'atr-orders__title' : 'sc-visually-hidden'}>
            {todo.length ? m.orders.rest : m.orders.all}
          </h2>
          <ul className="atr-orders__ledger">
            {rest.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="atr-orders__line">
                  <Mark order={order} />
                  <span className="atr-orders__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      {coversLabel(order.snapshot, m)}{m.common.sep}{m.common.period(order.snapshot.durationDays)}
                    </small>
                  </span>
                  <span className="atr-orders__meta">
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
  return <img className="atr-orders__mark" src={order.method.logo} alt="" aria-hidden="true" width={44} height={44} />;
}
