import { id, toMajor } from '../tool.helpers';

interface OrderLike {
  _id: unknown;
  code: string;
  status: string;
  provider?: string;
  snapshot: {
    title: string;
    amountMinor: number;
    currency: string;
    durationDays?: number | null;
    courseTitle?: string | null;
    courseTitles?: string[];
  };
  student?: {
    displayName?: string | null;
    accountDoc?: { fullname?: string | null; email?: string | null };
  };
  createdAt?: Date;
  paidAt?: Date | null;
}

export const toOrderRow = (order: OrderLike) => ({
  id: id(order._id),
  code: order.code,
  status: order.status,
  title: order.snapshot.title,
  studentName:
    order.student?.displayName ||
    order.student?.accountDoc?.fullname ||
    undefined,
  studentEmail: order.student?.accountDoc?.email || undefined,
  amount: toMajor(order.snapshot.amountMinor),
  currency: order.snapshot.currency,
  provider: order.provider,
  createdAt: order.createdAt,
  paidAt: order.paidAt ?? undefined,
});

export const looksLikeOrderCode = (value: string): boolean =>
  /^[A-Z]{2}-[A-Z0-9]{4,}$/i.test(value.trim());
