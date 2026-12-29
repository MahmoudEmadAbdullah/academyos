import { createHmac, timingSafeEqual } from 'node:crypto';

export const PAYMOB_HMAC_FIELDS = [
  'amount_cents',
  'created_at',
  'currency',
  'error_occured',
  'has_parent_transaction',
  'id',
  'integration_id',
  'is_3d_secure',
  'is_auth',
  'is_capture',
  'is_refunded',
  'is_standalone_payment',
  'is_voided',
  'order.id',
  'owner',
  'pending',
  'source_data.pan',
  'source_data.sub_type',
  'source_data.type',
  'success',
] as const;

const read = (source: unknown, path: string): unknown =>
  path.split('.').reduce<unknown>((value, key) => (value as Record<string, unknown> | null)?.[key], source);

export function paymobSignature(transaction: unknown, secret: string): string {
  const message = PAYMOB_HMAC_FIELDS.map((field) => {
    const value = read(transaction, field);
    return value === null || value === undefined ? '' : String(value);
  }).join('');
  return createHmac('sha512', secret).update(message).digest('hex');
}

export function verifyPaymobSignature(transaction: unknown, received: unknown, secret: string | null | undefined): boolean {
  if (!secret || !transaction || typeof received !== 'string' || !received) return false;
  const expected = Buffer.from(paymobSignature(transaction, secret));
  const given = Buffer.from(received.trim().toLowerCase());
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function paymobTransactionFromQuery(query: Record<string, unknown>): Record<string, unknown> {
  const text = (key: string): string => {
    const value = query[key];
    return typeof value === 'string' ? value : Array.isArray(value) && typeof value[0] === 'string' ? value[0] : '';
  };

  let createdAt = text('created_at');
  let currency = text('currency');
  if (!currency && createdAt.includes('¤cy=')) {
    [createdAt, currency] = createdAt.split('¤cy=');
  }

  return {
    amount_cents: text('amount_cents'),
    created_at: createdAt,
    currency,
    error_occured: text('error_occured'),
    has_parent_transaction: text('has_parent_transaction'),
    id: text('id'),
    integration_id: text('integration_id'),
    is_3d_secure: text('is_3d_secure'),
    is_auth: text('is_auth'),
    is_capture: text('is_capture'),
    is_refunded: text('is_refunded'),
    is_standalone_payment: text('is_standalone_payment'),
    is_voided: text('is_voided'),
    order: { id: text('order'), merchant_order_id: text('merchant_order_id') },
    owner: text('owner'),
    pending: text('pending'),
    source_data: { pan: text('source_data.pan'), sub_type: text('source_data.sub_type'), type: text('source_data.type') },
    success: text('success'),
  };
}
