import { paymobTransactionFromQuery, verifyPaymobSignature } from 'src/shared/utils/paymob-signature.util';
import { gatewayFee, parseFeeRule } from '../utils/gateway-fee.util';
import { BillingGateway, BillingGatewayEvent, BillingGatewayRequest } from './billing-gateway.types';
import { BillingGatewayKey, PaymentMethod } from '@academyos/enums';

const TIMEOUT_MS = 15_000;
const DEFAULT_FEE = { fixedMinor: 300, rateBps: 275 };
const OBJECT_ID = /^[a-f0-9]{24}$/i;

const env = () => ({
  base: (process.env.BILLING_PAYMOB_BASE_URL || 'https://accept.paymob.com').replace(/\/$/, ''),
  secretKey: process.env.BILLING_PAYMOB_SECRET_KEY || '',
  publicKey: process.env.BILLING_PAYMOB_PUBLIC_KEY || '',
  hmacSecret: process.env.BILLING_PAYMOB_HMAC_SECRET || '',
  apiKey: process.env.BILLING_PAYMOB_API_KEY || '',
  fee: parseFeeRule(process.env.BILLING_PAYMOB_FEE, DEFAULT_FEE),
  integrations: parseIntegrations(process.env.BILLING_PAYMOB_INTEGRATIONS),
});

function parseIntegrations(raw: string | undefined): Map<PaymentMethod, number> {
  const known = new Set<string>([PaymentMethod.CARD, PaymentMethod.WALLET, PaymentMethod.KIOSK]);
  const map = new Map<PaymentMethod, number>();
  for (const part of (raw ?? '').split(',')) {
    const [method, id] = part.split(':').map((value) => value?.trim());
    if (method && known.has(method) && /^\d+$/.test(id ?? '')) map.set(method as PaymentMethod, Number(id));
  }
  return map;
}

async function call<T>(url: string, init: { body: unknown; token?: string }): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(init.token ? { authorization: `Token ${init.token}` } : {}),
    },
    body: JSON.stringify(init.body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Paymob ${response.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text) as T;
}

const truthy = (value: unknown): boolean => value === true || value === 'true';

function methodOf(type: unknown): PaymentMethod | null {
  switch (String(type ?? '').toLowerCase()) {
    case 'card':
      return PaymentMethod.CARD;
    case 'wallet':
      return PaymentMethod.WALLET;
    case 'aggregator':
    case 'cash_present':
      return PaymentMethod.KIOSK;
    default:
      return null;
  }
}

function toEvent(transaction: Record<string, unknown>, integrations: Map<PaymentMethod, number>): BillingGatewayEvent | null {
  const ours = new Set(integrations.values());
  if (!ours.has(Number(transaction.integration_id))) return null;
  if (truthy(transaction.is_refund) || truthy(transaction.is_void) || truthy(transaction.is_refunded) || truthy(transaction.is_voided)) {
    return null;
  }

  const order = (transaction.order ?? {}) as Record<string, unknown>;
  const reference = String(order.merchant_order_id ?? transaction.special_reference ?? '');
  const success = truthy(transaction.success) && !truthy(transaction.error_occured);
  const data = (transaction.data ?? {}) as Record<string, unknown>;
  const source = (transaction.source_data ?? {}) as Record<string, unknown>;

  return {
    paymentId: OBJECT_ID.test(reference) ? reference : null,
    providerTransactionId: String(transaction.id ?? ''),
    status: success ? 'paid' : truthy(transaction.pending) ? 'pending' : 'failed',
    totalMinor: Number(transaction.amount_cents),
    currency: String(transaction.currency ?? '').toUpperCase(),
    method: methodOf(source.type),
    message: typeof data.message === 'string' && data.message ? data.message.slice(0, 300) : null,
    raw: transaction,
  };
}

export const PAYMOB_BILLING_GATEWAY: BillingGateway = {
  key: BillingGatewayKey.PAYMOB,
  name: 'Paymob',
  currencies: ['EGP'],

  methods() {
    return [...env().integrations.keys()];
  },

  configured() {
    const config = env();
    return Boolean(config.secretKey && config.publicKey && config.hmacSecret && config.integrations.size);
  },

  fee(amountMinor) {
    return gatewayFee(amountMinor, env().fee);
  },

  async createCheckout(input) {
    const config = env();
    const [first, ...rest] = input.payer.name.trim().split(/\s+/);

    const intention = await call<{ id?: string; client_secret?: string }>(`${config.base}/v1/intention/`, {
      token: config.secretKey,
      body: {
        amount: input.totalMinor,
        currency: input.currency,
        payment_methods: [...config.integrations.values()],
        items: [
          { name: input.label.slice(0, 50), amount: input.amountMinor, description: input.label.slice(0, 255), quantity: 1 },
          ...(input.feeMinor > 0
            ? [{ name: 'رسوم الدفع الإلكتروني', amount: input.feeMinor, description: 'Online payment fee', quantity: 1 }]
            : []),
        ],
        billing_data: {
          first_name: first || 'NA',
          last_name: rest.join(' ') || 'NA',
          email: input.payer.email || `payer-${input.paymentId}@example.com`,
          phone_number: input.payer.phone || 'NA',
          apartment: 'NA',
          floor: 'NA',
          street: 'NA',
          building: 'NA',
          city: 'NA',
          country: 'EG',
          state: 'NA',
        },
        special_reference: input.paymentId,
        expiration: Math.max(60, Math.round((input.expiresAt.getTime() - Date.now()) / 1000)),
        notification_url: input.notificationUrl,
        redirection_url: input.returnUrl,
        extras: { payment: input.paymentId },
      },
    });

    if (!intention.client_secret) throw new Error('Paymob: intention without client_secret');
    const url = `${config.base}/unifiedcheckout/?publicKey=${encodeURIComponent(config.publicKey)}&clientSecret=${encodeURIComponent(intention.client_secret)}`;
    return { url, providerRef: String(intention.id ?? '') };
  },

  verifyWebhook(request: BillingGatewayRequest) {
    const transaction = (request.body as { obj?: unknown } | null)?.obj;
    return verifyPaymobSignature(transaction, request.query.hmac, env().hmacSecret);
  },

  parseWebhook(request: BillingGatewayRequest) {
    const payload = request.body as { type?: string; obj?: Record<string, unknown> } | null;
    if (payload?.type !== 'TRANSACTION' || !payload.obj) return null;
    return toEvent(payload.obj, env().integrations);
  },

  parseReturn(query) {
    const config = env();
    const transaction = paymobTransactionFromQuery(query);
    const reference = String((transaction.order as Record<string, unknown>).merchant_order_id ?? '');
    const paymentId = OBJECT_ID.test(reference) ? reference : null;
    const verified = verifyPaymobSignature(transaction, query.hmac, config.hmacSecret);
    return { paymentId, verified, event: verified ? toEvent(transaction, config.integrations) : null };
  },

  async inquire(paymentId) {
    const config = env();
    if (!config.apiKey) return null;
    const { token } = await call<{ token: string }>(`${config.base}/api/auth/tokens`, { body: { api_key: config.apiKey } });
    try {
      const transaction = await call<Record<string, unknown>>(`${config.base}/api/ecommerce/orders/transaction_inquiry`, {
        body: { auth_token: token, merchant_order_id: paymentId },
      });
      return transaction?.id ? toEvent(transaction, config.integrations) : null;
    } catch {
      return null;
    }
  },
};
