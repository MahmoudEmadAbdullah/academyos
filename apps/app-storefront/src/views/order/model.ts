import { notFound, redirect } from 'next/navigation';
import { getStoreOrder, type OrderView } from '@/lib/commerce';
import { getI18n } from '@/lib/i18n/current';
import { loginHref, orderHref } from '@/lib/routes';
import type { readStudent } from '@/lib/student-session';

type Student = Awaited<ReturnType<typeof readStudent>>;

export async function loadOrderView(
  code: string,
  pending: Promise<Student>,
  query: { e?: string; sent?: string; cancelled?: string },
) {
  const [student, first, { m, f }] = await Promise.all([pending, getStoreOrder(code, false), getI18n()]);
  if (!student) redirect(loginHref(orderHref(code)));

  let view: OrderView | null = first;
  if (view && view.order.method.kind === 'GATEWAY' && view.order.status === 'PENDING') {
    view = await getStoreOrder(code, true);
  }
  if (!view) notFound();

  const { order, instructions, rejectedProofs } = view;
  const manual = order.method.kind === 'MANUAL';
  const steps = manual ? m.orders.manualSteps : m.orders.gatewaySteps;

  return {
    m,
    f,
    order,
    instructions,
    rejectedProofs,
    manual,
    amount: f.money(order.snapshot.amountMinor, order.snapshot.currency),
    canSubmit: manual && (order.status === 'PENDING' || order.status === 'REJECTED'),
    transferCode: instructions.find((row) => row.key === 'transferCode')?.value,
    steps,
    reached:
      order.status === 'PAID'
        ? steps.length
        : order.status === 'AWAITING_REVIEW'
          ? 2
          : order.status === 'PENDING' || order.status === 'REJECTED'
            ? manual
              ? 0
              : 1
            : -1,
    phone: student.phone ?? '',
    error: query.e,
    justSent: Boolean(query.sent),
    cancelled: Boolean(query.cancelled),
  };
}

export type OrderViewProps = Awaited<ReturnType<typeof loadOrderView>>;
