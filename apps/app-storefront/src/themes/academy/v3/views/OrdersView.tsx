import Link from 'next/link';
import { coversLabel, type StoreOrder } from '@/lib/commerce';
import { COURSES_SLUG, orderHref } from '@/lib/routes';
import type { OrdersViewProps } from '@/views';
import { Icon } from '../widgets/_icons';
import { AccountHead, AccountShell } from './_account';

export function OrdersView({ m, f, orders, todo, rest }: OrdersViewProps) {
  return (
    <AccountShell m={m} active="orders">
      <AccountHead
        title={m.orders.title}
        lead={orders.length ? m.orders.count(orders.length, todo.length) : m.orders.intro}
        aside={
          <Link href={COURSES_SLUG} className="acd-btn acd-btn--ghost acd-btn--sm">
            {m.orders.browse}
          </Link>
        }
      />

      {!orders.length ? (
        <div className="acd-empty">
          <Icon name="book" size={30} />
          <p>{m.orders.empty}</p>
          <Link href={COURSES_SLUG} className="acd-btn acd-btn--primary">
            {m.orders.browse}
          </Link>
        </div>
      ) : null}

      {todo.length ? (
        <section className="acd-acct__section" aria-labelledby="todo-title">
          <h2 id="todo-title" className="acd-acct__label">
            {m.orders.todo}
          </h2>
          <ul className="acd-todo">
            {todo.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="acd-todo__card">
                  <Mark order={order} />
                  <span className="acd-todo__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      {coversLabel(order.snapshot, m)}
                      {m.common.sep}
                      {m.common.period(order.snapshot.durationDays)}
                    </small>
                    <span className="sc-orders__status" data-status={order.status}>
                      {m.orders.status[order.status]}
                    </span>
                  </span>
                  <span className="acd-todo__side">
                    <strong>{f.money(order.snapshot.amountMinor, order.snapshot.currency)}</strong>
                    <span className="acd-btn acd-btn--primary acd-btn--sm">{m.orders.action[order.status]}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {rest.length ? (
        <section className="acd-acct__section" aria-labelledby="rest-title">
          <h2 id="rest-title" className={todo.length ? 'acd-acct__label' : 'sc-visually-hidden'}>
            {todo.length ? m.orders.rest : m.orders.all}
          </h2>
          <ul className="acd-ledger">
            {rest.map((order) => (
              <li key={order.code}>
                <Link href={orderHref(order.code)} className="acd-ledger__row">
                  <Mark order={order} />
                  <span className="acd-ledger__main">
                    <b>{order.snapshot.title}</b>
                    <small>
                      <span dir="ltr">{order.code}</span>
                      {m.common.sep}
                      {f.date(order.createdAt)}
                    </small>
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
    </AccountShell>
  );
}

function Mark({ order }: { order: StoreOrder }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img className="acd-paymark" src={order.method.logo} alt="" aria-hidden="true" width={40} height={40} />;
}
