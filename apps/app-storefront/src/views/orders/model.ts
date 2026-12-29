import { redirect } from 'next/navigation';
import { getMyOrders, type StoreOrder } from '@/lib/commerce';
import { ORDERS_SLUG, loginHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';
import { getI18n } from '@/lib/i18n/current';

type Student = Awaited<ReturnType<typeof readStudent>>;

export const needsAction = (status: StoreOrder['status']): boolean => status === 'PENDING' || status === 'REJECTED';

export async function loadOrdersView(pending: Promise<Student>) {
  const [student, orders, { m, f }] = await Promise.all([pending, getMyOrders(), getI18n()]);
  if (!student) redirect(loginHref(ORDERS_SLUG));
  return {
    m,
    f,
    orders,
    todo: orders.filter((order) => needsAction(order.status)),
    rest: orders.filter((order) => !needsAction(order.status)),
  };
}

export type OrdersViewProps = Awaited<ReturnType<typeof loadOrdersView>>;
