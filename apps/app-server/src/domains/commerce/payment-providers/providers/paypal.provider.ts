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

const HOSTS = { sandbox: 'https://api-m.sandbox.paypal.com', live: 'https://api-m.paypal.com' } as const;
const TIMEOUT_MS = 15_000;

interface PaypalAmount {
  value: string;
  currency_code: string;
}

interface PaypalCapture {
  id: string;
  status: string;
  custom_id?: string;
  amount: PaypalAmount;
}

interface PaypalOrder {
  id: string;
  status: 'CREATED' | 'SAVED' | 'APPROVED' | 'VOIDED' | 'COMPLETED' | 'PAYER_ACTION_REQUIRED';
  links?: { href: string; rel: string }[];
  purchase_units?: {
    custom_id?: string;
    amount?: PaypalAmount;
    payments?: { captures?: PaypalCapture[] };
  }[];
}

const host = (config: ProviderConfig) => HOSTS[config.mode === 'live' ? 'live' : 'sandbox'];

async function token(config: ProviderConfig): Promise<string> {
  const response = await fetch(`${host(config)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      authorization: `Basic ${Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64')}`,
      'content-type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await response.json().catch(() => ({}))) as { access_token?: string; error_description?: string };
  if (!response.ok || !data.access_token) {
    throw new Error(`PayPal ${response.status}: ${data.error_description ?? 'الـClient ID أو الـSecret غير صحيح — أو الوضع (sandbox/live) غير مطابق'}`);
  }
  return data.access_token;
}

async function call<T>(config: ProviderConfig, path: string, init: { method?: string; body?: unknown; requestId?: string } = {}) {
  const response = await fetch(`${host(config)}${path}`, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: {
      authorization: `Bearer ${await token(config)}`,
      'content-type': 'application/json',
      ...(init.requestId ? { 'PayPal-Request-Id': init.requestId } : {}),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const data = (await response.json().catch(() => ({}))) as T & { message?: string; details?: { issue?: string }[] };
  return { ok: response.ok, status: response.status, data };
}

const toValue = (minor: number) => (minor / 100).toFixed(2);
const toMinor = (value: string) => Math.round(Number(value) * 100);

function captureEvent(capture: PaypalCapture, orderCode: string): GatewayEvent {
  return {
    orderCode,
    providerTransactionId: capture.id,
    status: capture.status === 'COMPLETED' ? 'paid' : capture.status === 'DECLINED' ? 'failed' : 'pending',
    amountMinor: toMinor(capture.amount.value),
    currency: capture.amount.currency_code.toUpperCase(),
    raw: capture,
  };
}

function orderEvent(order: PaypalOrder): GatewayEvent | null {
  const unit = order.purchase_units?.[0];
  const code = unit?.custom_id;
  if (!code) return null;

  const capture = unit.payments?.captures?.[0];
  if (capture) return captureEvent(capture, code);

  return {
    orderCode: code,
    providerTransactionId: order.id,
    providerRef: order.id,
    status: order.status === 'VOIDED' ? 'failed' : 'pending',
    amountMinor: unit.amount ? toMinor(unit.amount.value) : 0,
    currency: (unit.amount?.currency_code ?? '').toUpperCase(),
    raw: order,
  };
}

const header = (headers: WebhookRequest['headers'], name: string): string => {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : (value ?? '');
};

const paypalGateway: GatewayAdapter = {
  async testConnection(config) {
    await token(config);
    if (!config.webhookId) throw new Error('رقم الـWebhook مفقود — لا يمكن دونه التحقّق من أن الإشعارات صادرة عن PayPal');
  },

  async createCheckout(request: CheckoutRequest, config): Promise<CheckoutSession> {
    const { ok, status, data } = await call<PaypalOrder>(config, '/v2/checkout/orders', {
      body: {
        intent: 'CAPTURE',
        purchase_units: [
          {
            custom_id: request.orderCode,
            invoice_id: `${request.orderCode}.${Date.now().toString(36)}`,
            description: request.title.slice(0, 127),
            amount: { currency_code: request.currency, value: toValue(request.amountMinor) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              user_action: 'PAY_NOW',
              shipping_preference: 'NO_SHIPPING',
              return_url: request.returnUrl,
              cancel_url: request.cancelUrl,
            },
          },
        },
      },
    });
    if (!ok) throw new Error(`PayPal ${status}: ${data.details?.[0]?.issue ?? data.message ?? 'تعذّر إنشاء الطلب'}`);

    const approve = data.links?.find((link) => link.rel === 'payer-action' || link.rel === 'approve')?.href;
    if (!approve) throw new Error('لم يُرجع PayPal رابط الموافقة');
    return { redirectUrl: approve, providerRef: data.id };
  },

  async verifyWebhook(request, config) {
    if (!config.webhookId) return false;
    const { ok, data } = await call<{ verification_status?: string }>(config, '/v1/notifications/verify-webhook-signature', {
      body: {
        auth_algo: header(request.headers, 'paypal-auth-algo'),
        cert_url: header(request.headers, 'paypal-cert-url'),
        transmission_id: header(request.headers, 'paypal-transmission-id'),
        transmission_sig: header(request.headers, 'paypal-transmission-sig'),
        transmission_time: header(request.headers, 'paypal-transmission-time'),
        webhook_id: config.webhookId,
        webhook_event: request.body,
      },
    });
    return ok && data.verification_status === 'SUCCESS';
  },

  parseWebhook(body) {
    const event = body as { event_type?: string; resource?: unknown } | null;
    switch (event?.event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
      case 'PAYMENT.CAPTURE.DENIED': {
        const capture = event.resource as PaypalCapture;
        return capture.custom_id ? captureEvent(capture, capture.custom_id) : null;
      }
      case 'CHECKOUT.ORDER.APPROVED':
        return orderEvent(event.resource as PaypalOrder);
      default:
        return null;
    }
  },

  async fetchStatus(providerRef, config) {
    const path = `/v2/checkout/orders/${encodeURIComponent(providerRef)}`;
    const current = await call<PaypalOrder>(config, path);
    if (!current.ok) return null;
    if (current.data.status !== 'APPROVED') return orderEvent(current.data);

    const captured = await call<PaypalOrder>(config, `${path}/capture`, { body: {}, requestId: `capture-${providerRef}` });
    if (captured.ok) return orderEvent(captured.data);

    const again = await call<PaypalOrder>(config, path);
    return again.ok ? orderEvent(again.data) : null;
  },

  returnOrderCode: () => null,
};

export const PAYPAL_PROVIDER = defineProvider({
  key: PaymentProviderKey.PAYPAL,
  kind: PaymentProviderKind.GATEWAY,
  name: 'PayPal',
  tagline: 'للطلاب خارج البلاد — حساب PayPal أو بطاقة',
  description:
    'يدفع الطالب من حساب PayPal أو ببطاقته في صفحة PayPal، ويُفعَّل الاشتراك تلقائيًّا. لا يقبل PayPal الجنيه ولا الريال ولا الدرهم — ويظهر فقط إذا كانت عملة منصّتك الدولار أو اليورو أو الإسترليني.',
  markets: ['دولي'],
  brand: { color: '#003087', mark: 'P' },
  logo: '/payment-logos/paypal.png',
  currencies: ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'NZD', 'SGD', 'HKD'],
  singleton: true,
  setupSteps: [
    'من developer.paypal.com ← Apps & Credentials: أنشئ App وانسخ الـClient ID والـSecret (Sandbox للتجربة).',
    'في الـApp نفسه ← Webhooks ← Add webhook: أدخل «عنوان الإشعارات» الموضّح أدناه.',
    'اختر الأحداث: Checkout order approved و Payment capture completed و Payment capture denied.',
    'انسخ رقم الـWebhook ID وأدخله هنا.',
  ],
  fields: [
    { key: 'clientId', label: 'Client ID', type: 'text', required: true, ltr: true },
    { key: 'clientSecret', label: 'Secret', type: 'secret', required: true, ltr: true },
    { key: 'webhookId', label: 'Webhook ID', type: 'text', required: true, ltr: true, placeholder: '8PT597110X687430LKGECATA' },
    {
      key: 'mode',
      label: 'الوضع',
      type: 'select',
      required: true,
      options: [
        { value: 'sandbox', label: 'Sandbox — تجريبي' },
        { value: 'live', label: 'حقيقي' },
      ],
      help: 'يجب أن يطابق نوع الـApp في لوحة PayPal.',
    },
  ],
  gateway: paypalGateway,
});
