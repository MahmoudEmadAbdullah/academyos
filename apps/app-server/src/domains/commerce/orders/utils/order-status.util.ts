import { randomInt } from 'node:crypto';
import { FilterQuery } from 'mongoose';
import { ORDER_CODE_ALPHABET, ORDER_CODE_LENGTH, ORDER_CODE_PREFIX } from 'src/shared/constants';
import { OrderDocument } from '../schemas/order.schema';
import { OrderStatus } from '@academyos/enums';

export function effectiveStatus(order: Pick<OrderDocument, 'status' | 'expiresAt'>): OrderStatus {
  if (order.status === OrderStatus.PENDING && order.expiresAt.getTime() <= Date.now()) {
    return OrderStatus.EXPIRED;
  }
  return order.status;
}

export function statusFilter(status: OrderStatus): FilterQuery<OrderDocument> {
  const now = new Date();
  if (status === OrderStatus.PENDING) return { status: OrderStatus.PENDING, expiresAt: { $gt: now } };
  if (status === OrderStatus.EXPIRED) return { status: OrderStatus.PENDING, expiresAt: { $lte: now } };
  return { status };
}

export const generateOrderCode = (): string =>
  `${ORDER_CODE_PREFIX}-${Array.from({ length: ORDER_CODE_LENGTH }, () => ORDER_CODE_ALPHABET[randomInt(ORDER_CODE_ALPHABET.length)]).join('')}`;

export const normalizeReference = (raw: string | null | undefined): string | null => {
  const value = (raw ?? '').toUpperCase().replace(/[\s-]/g, '');
  return value || null;
};
