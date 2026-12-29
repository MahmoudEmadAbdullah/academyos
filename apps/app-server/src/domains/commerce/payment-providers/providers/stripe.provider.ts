import { createHmac, timingSafeEqual } from 'node:crypto';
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

const API = 'https://api.stripe.com/v1';
const TIMEOUT_MS = 15_000;
const SIGNATURE_TOLERANCE_SEC = 300;

interface StripeSession {
  id: string;
  url: string | null;
  status: 'open' | 'complete' | 'expired';
  payment_status: 'paid' | 'unpaid' | 'no_payment_required';
  client_reference_id: string | null;
  payment_intent: string | null;
  amount_total: number | null;
  currency: string | null;
}

function encode(params: Record<string, string | number | undefined>): string {
  return Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');
}

async function call<T>(config: ProviderConfig, path: string, body?: Record<string, string | number | undefined>): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      authorization: `Bearer ${config.secretKey}`,
      ...(body ? { 'content-type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: body ? encode(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  const data = (await response.json().catch(() => ({}))) as { error?: { message?: string } } & T;
  if (!response.ok) throw new Error(`Stripe ${response.status}: ${data.error?.message ?? 'خطأ غير معروف'}`);
  return data;
}

function toEvent(session: StripeSession, status: GatewayEvent['status']): GatewayEvent {
  return {
    orderCode: session.client_reference_id ?? '',
    providerTransactionId: session.payment_intent ?? session.id,
    providerRef: session.id,
    status,
    amountMinor: session.amount_total ?? 0,
    currency: (session.currency ?? '').toUpperCase(),
    raw: session,
  };
}

const sessionStatus = (session: StripeSession): GatewayEvent['status'] =>
  session.payment_status === 'paid' ? 'paid' : session.status === 'expired' ? 'failed' : 'pending';

const header = (headers: WebhookRequest['headers'], name: string): string => {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : (value ?? '');
};

const stripeGateway: GatewayAdapter = {
  async testConnection(config) {
    if (!/^sk_(test|live)_/.test(config.secretKey ?? '')) {
      throw new Error('يجب أن يبدأ المفتاح السرّي بـ sk_test_ أو sk_live_ — وليس المفتاح العام pk_');
    }
    if (!/^whsec_/.test(config.webhookSecret ?? '')) throw new Error('يجب أن يبدأ سرّ الإشعارات بـ whsec_');
    await call(config, '/balance');
  },

  async createCheckout(request: CheckoutRequest, config): Promise<CheckoutSession> {
    const session = await call<StripeSession>(config, '/checkout/sessions', {
      mode: 'payment',
      client_reference_id: request.orderCode,
      'metadata[order]': request.orderCode,
      customer_email: request.student.email ?? undefined,
      'line_items[0][quantity]': 1,
      'line_items[0][price_data][currency]': request.currency.toLowerCase(),
      'line_items[0][price_data][unit_amount]': request.amountMinor,
      'line_items[0][price_data][product_data][name]': request.title,
      success_url: request.returnUrl,
      cancel_url: request.cancelUrl,
      expires_at: Math.floor(Date.now() / 1000) + 23 * 60 * 60,
    });

    if (!session.url) throw new Error('لم يُرجع Stripe رابط صفحة الدفع');
    return { redirectUrl: session.url, providerRef: session.id };
  },

  verifyWebhook(request, config) {
    const signature = header(request.headers, 'stripe-signature');
    if (!signature || !request.rawBody || !config.webhookSecret) return false;

    const parts = signature.split(',').map((part) => part.split('=') as [string, string]);
    const timestamp = Number(parts.find(([key]) => key === 't')?.[1]);
    if (!timestamp || Math.abs(Date.now() / 1000 - timestamp) > SIGNATURE_TOLERANCE_SEC) return false;

    const expected = Buffer.from(
      createHmac('sha256', config.webhookSecret).update(`${timestamp}.${request.rawBody}`).digest('hex'),
    );
    return parts
      .filter(([key]) => key === 'v1')
      .some(([, value]) => {
        const candidate = Buffer.from(value ?? '');
        return candidate.length === expected.length && timingSafeEqual(candidate, expected);
      });
  },

  parseWebhook(body) {
    const event = body as { type?: string; data?: { object?: StripeSession } } | null;
    const session = event?.data?.object;
    if (!session?.client_reference_id) return null;

    switch (event?.type) {
      case 'checkout.session.completed':
        return toEvent(session, session.payment_status === 'paid' ? 'paid' : 'pending');
      case 'checkout.session.async_payment_succeeded':
        return toEvent(session, 'paid');
      case 'checkout.session.async_payment_failed':
        return toEvent(session, 'failed');
      default:
        return null;
    }
  },

  async fetchStatus(providerRef, config) {
    const session = await call<StripeSession>(config, `/checkout/sessions/${encodeURIComponent(providerRef)}`);
    return session.client_reference_id ? toEvent(session, sessionStatus(session)) : null;
  },
  returnOrderCode: () => null,
};

export const STRIPE_PROVIDER = defineProvider({
  key: PaymentProviderKey.STRIPE,
  kind: PaymentProviderKind.GATEWAY,
  name: 'Stripe',
  tagline: 'بطاقات عالمية و Apple Pay — تفعيل فوري',
  description:
    'يدفع الطالب بالبطاقة أو Apple Pay / Google Pay في صفحة Stripe. يتطلّب حساب Stripe في دولة مدعومة (الإمارات، أوروبا، أمريكا…) — لا يتيح Stripe فتح حسابات في مصر.',
  markets: ['الإمارات', 'أوروبا', 'أمريكا'],
  brand: { color: '#635BFF', mark: 'S' },
  logo: '/payment-logos/stripe.png',
  currencies: ['EGP', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'QAR', 'MAD', 'CAD', 'AUD'],
  singleton: true,
  setupSteps: [
    'من لوحة Stripe ← Developers ← API keys: انسخ الـSecret key (sk_test_ للتجربة).',
    'من Developers ← Webhooks ← Add endpoint: أدخل «عنوان الإشعارات» الموضّح أدناه.',
    'اختر الأحداث: checkout.session.completed و checkout.session.async_payment_succeeded و checkout.session.async_payment_failed.',
    'انسخ الـSigning secret (whsec_…) وأدخله هنا.',
  ],
  fields: [
    { key: 'secretKey', label: 'Secret key', type: 'secret', required: true, ltr: true, placeholder: 'sk_test_…' },
    { key: 'webhookSecret', label: 'Webhook signing secret', type: 'secret', required: true, ltr: true, placeholder: 'whsec_…' },
  ],
  gateway: stripeGateway,
});
