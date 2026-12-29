import { verifyPaymobSignature } from 'src/shared/utils/paymob-signature.util';
import {
  CheckoutRequest,
  CheckoutSession,
  GatewayAdapter,
  GatewayEvent,
  ProviderConfig,
  WebhookRequest,
  defineProvider,
} from '../payment-provider.types';
import { PaymentProviderKey, PaymentProviderKind } from '@academyos/enums';

const API = 'https://accept.paymob.com/api';
const TIMEOUT_MS = 15_000;

interface PaymobTransaction {
  id: number;
  success: boolean;
  pending: boolean;
  amount_cents: number;
  currency: string;
  order?: { id: number; merchant_order_id?: string };
  [key: string]: unknown;
}

async function call<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Paymob ${response.status}: ${text.slice(0, 200)}`);
  }
  return JSON.parse(text) as T;
}

const authToken = async (config: ProviderConfig) =>
  (await call<{ token: string }>('/auth/tokens', { api_key: config.apiKey })).token;

const orderCodeOf = (merchantOrderId: string | undefined): string => (merchantOrderId ?? '').split('.')[0];

function toEvent(transaction: PaymobTransaction): GatewayEvent {
  return {
    orderCode: orderCodeOf(transaction.order?.merchant_order_id),
    providerTransactionId: String(transaction.id),
    status: transaction.success ? 'paid' : transaction.pending ? 'pending' : 'failed',
    amountMinor: Number(transaction.amount_cents),
    currency: String(transaction.currency).toUpperCase(),
    raw: transaction,
  };
}

const paymobGateway: GatewayAdapter = {
  async testConnection(config) {
    await authToken(config);
    if (!/^\d+$/.test(config.integrationId ?? '')) throw new Error('يجب أن يتكوّن رقم الـintegration من أرقام فقط');
    if (!/^\d+$/.test(config.iframeId ?? '')) throw new Error('يجب أن يتكوّن رقم الـiframe من أرقام فقط');
  },

  async createCheckout(request: CheckoutRequest, config): Promise<CheckoutSession> {
    const token = await authToken(config);
    const merchantOrderId = `${request.orderCode}.${Date.now().toString(36)}`;

    const order = await call<{ id: number }>('/ecommerce/orders', {
      auth_token: token,
      delivery_needed: false,
      amount_cents: request.amountMinor,
      currency: request.currency,
      merchant_order_id: merchantOrderId,
      items: [],
    });

    const [first, ...rest] = request.student.fullname.trim().split(/\s+/);
    const paymentKey = await call<{ token: string }>('/acceptance/payment_keys', {
      auth_token: token,
      amount_cents: request.amountMinor,
      expiration: 3600,
      order_id: order.id,
      currency: request.currency,
      integration_id: Number(config.integrationId),
      billing_data: {
        first_name: first || 'NA',
        last_name: rest.join(' ') || 'NA',
        email: request.student.email || 'NA',
        phone_number: request.student.phone || 'NA',
        apartment: 'NA',
        floor: 'NA',
        street: 'NA',
        building: 'NA',
        shipping_method: 'NA',
        postal_code: 'NA',
        city: 'NA',
        country: 'EG',
        state: 'NA',
      },
    });

    return {
      redirectUrl: `${API}/acceptance/iframes/${config.iframeId}?payment_token=${paymentKey.token}`,
      providerRef: merchantOrderId,
    };
  },

  verifyWebhook(request: WebhookRequest, config) {
    const transaction = (request.body as { obj?: unknown } | null)?.obj;
    return verifyPaymobSignature(transaction, request.query.hmac, config.hmacSecret);
  },

  parseWebhook(body) {
    const payload = body as { type?: string; obj?: PaymobTransaction } | null;
    if (payload?.type !== 'TRANSACTION' || !payload.obj) return null;
    return toEvent(payload.obj);
  },

  async fetchStatus(providerRef, config) {
    const token = await authToken(config);
    try {
      const transaction = await call<PaymobTransaction>('/ecommerce/orders/transaction_inquiry', {
        auth_token: token,
        merchant_order_id: providerRef,
      });
      return transaction?.id ? toEvent(transaction) : null;
    } catch {
      return null;
    }
  },

  returnOrderCode(query) {
    return orderCodeOf(typeof query.merchant_order_id === 'string' ? query.merchant_order_id : undefined) || null;
  },
};

export const PAYMOB_PROVIDER = defineProvider({
  key: PaymentProviderKey.PAYMOB,
  kind: PaymentProviderKind.GATEWAY,
  name: 'Paymob',
  tagline: 'بطاقات ومحافظ وتقسيط — تفعيل فوري',
  description: 'يدفع الطالب بالبطاقة في صفحة Paymob، ويُفعَّل الاشتراك تلقائيًّا فور تأكيد الدفع.',
  markets: ['مصر', 'السعودية', 'الإمارات'],
  brand: { color: '#1F4FFF', mark: 'P' },
  logo: '/payment-logos/paymob.png',
  currencies: ['EGP', 'SAR', 'AED'],
  singleton: true,
  gateway: paymobGateway,
  setupSteps: [
    'من لوحة Paymob ← Settings ← Account Info: انسخ الـAPI Key والـHMAC.',
    'من Developers ← Payment Integrations: انسخ رقم الـintegration الخاص بالبطاقات.',
    'من Developers ← iframes: انسخ رقم الـiframe.',
    'في الـintegration نفسه: أدخل «عنوان الإشعارات» الموضّح أدناه في Transaction processed callback.',
    'وأدخل «عنوان العودة» في Transaction response callback — ومنه يعود الطالب إلى صفحة طلبه.',
  ],
  fields: [
    { key: 'apiKey', label: 'API Key', type: 'secret', required: true, ltr: true },
    { key: 'hmacSecret', label: 'HMAC Secret', type: 'secret', required: true, ltr: true },
    { key: 'integrationId', label: 'Integration ID (البطاقات)', type: 'text', required: true, ltr: true, placeholder: '1234567' },
    { key: 'iframeId', label: 'iFrame ID', type: 'text', required: true, ltr: true, placeholder: '765432' },
    {
      key: 'mode',
      label: 'الوضع',
      type: 'select',
      required: true,
      options: [
        { value: 'test', label: 'تجريبي — مفاتيح test' },
        { value: 'live', label: 'حقيقي' },
      ],
      help: 'يجب أن يطابق نوع المفاتيح. يظهر الوضع التجريبي بشارة واضحة في صفحة الدفع.',
    },
  ],
});
