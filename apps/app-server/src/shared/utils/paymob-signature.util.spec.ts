import { createHmac } from 'node:crypto';
import { paymobSignature, paymobTransactionFromQuery, verifyPaymobSignature } from './paymob-signature.util';

const SECRET = 'test-hmac-secret';

const transaction = {
  amount_cents: 51675,
  created_at: '2026-10-26T12:00:00.000000',
  currency: 'EGP',
  error_occured: false,
  has_parent_transaction: false,
  id: 98765,
  integration_id: 4321,
  is_3d_secure: true,
  is_auth: false,
  is_capture: false,
  is_refunded: false,
  is_standalone_payment: true,
  is_voided: false,
  order: { id: 1234, merchant_order_id: '6720a1b2c3d4e5f6a7b8c9d0' },
  owner: 77,
  pending: false,
  source_data: { pan: '2346', sub_type: 'MasterCard', type: 'card' },
  success: true,
};

const manual = createHmac('sha512', SECRET)
  .update('516752026-10-26T12:00:00.000000EGPfalsefalse987654321truefalsefalsefalsetruefalse123477false2346MasterCardcardtrue')
  .digest('hex');

describe('paymobSignature', () => {
  it('matches the documented field order', () => {
    expect(paymobSignature(transaction, SECRET)).toBe(manual);
  });

  it('accepts the right signature in any case', () => {
    expect(verifyPaymobSignature(transaction, manual, SECRET)).toBe(true);
    expect(verifyPaymobSignature(transaction, manual.toUpperCase(), SECRET)).toBe(true);
  });

  it('rejects a tampered amount', () => {
    expect(verifyPaymobSignature({ ...transaction, amount_cents: 100 }, manual, SECRET)).toBe(false);
  });

  it('fails closed without a secret or a signature', () => {
    expect(verifyPaymobSignature(transaction, manual, '')).toBe(false);
    expect(verifyPaymobSignature(transaction, manual, undefined)).toBe(false);
    expect(verifyPaymobSignature(transaction, '', SECRET)).toBe(false);
    expect(verifyPaymobSignature(transaction, ['x'], SECRET)).toBe(false);
  });
});

describe('paymobTransactionFromQuery', () => {
  const query = {
    amount_cents: '51675',
    created_at: '2026-10-26T12:00:00.000000',
    currency: 'EGP',
    error_occured: 'false',
    has_parent_transaction: 'false',
    id: '98765',
    integration_id: '4321',
    is_3d_secure: 'true',
    is_auth: 'false',
    is_capture: 'false',
    is_refunded: 'false',
    is_standalone_payment: 'true',
    is_voided: 'false',
    order: '1234',
    merchant_order_id: '6720a1b2c3d4e5f6a7b8c9d0',
    owner: '77',
    pending: 'false',
    'source_data.pan': '2346',
    'source_data.sub_type': 'MasterCard',
    'source_data.type': 'card',
    success: 'true',
    hmac: manual,
  };

  it('signs the redirect query like the callback body', () => {
    expect(verifyPaymobSignature(paymobTransactionFromQuery(query), query.hmac, SECRET)).toBe(true);
  });

  it('repairs the decoded &curren entity', () => {
    const broken: Record<string, unknown> = { ...query, created_at: '2026-10-26T12:00:00.000000¤cy=EGP' };
    delete broken.currency;
    const repaired = paymobTransactionFromQuery(broken);
    expect(repaired.currency).toBe('EGP');
    expect(verifyPaymobSignature(repaired, query.hmac, SECRET)).toBe(true);
  });
});
