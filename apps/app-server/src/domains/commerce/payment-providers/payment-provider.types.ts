import { PaymentProviderKey, PaymentProviderKind } from '@academyos/enums';

export interface ProviderField {
  key: string;
  label: string;
  type: 'text' | 'secret' | 'textarea' | 'select';
  required: boolean;
  placeholder?: string;
  help?: string;
  options?: { value: string; label: string }[];
  ltr?: boolean;
  public?: boolean;
}

export type ProviderConfig = Record<string, string>;

export interface GatewayEvent {
  orderCode: string;
  providerTransactionId: string;
  providerRef?: string;
  status: 'paid' | 'failed' | 'pending';
  amountMinor: number;
  currency: string;
  raw: unknown;
}

export interface CheckoutRequest {
  orderCode: string;
  title: string;
  amountMinor: number;
  currency: string;
  returnUrl: string;
  cancelUrl: string;
  student: { fullname: string; email: string | null; phone: string | null };
}

export interface CheckoutSession {
  redirectUrl: string;
  providerRef: string;
}

export interface WebhookRequest {
  body: unknown;
  rawBody: string | null;
  query: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
}

export interface GatewayAdapter {
  testConnection(config: ProviderConfig): Promise<void>;
  createCheckout(request: CheckoutRequest, config: ProviderConfig): Promise<CheckoutSession>;
  verifyWebhook(request: WebhookRequest, config: ProviderConfig): boolean | Promise<boolean>;
  parseWebhook(body: unknown): GatewayEvent | null;
  fetchStatus(providerRef: string, config: ProviderConfig): Promise<GatewayEvent | null>;
  returnOrderCode(query: Record<string, unknown>): string | null;
}

export interface PaymentProviderDefinition {
  key: PaymentProviderKey;
  kind: PaymentProviderKind;
  name: string;
  tagline: string;
  description: string;
  markets: string[];
  brand: { color: string; mark: string };
  logo: string;
  currencies?: string[];
  fields: ProviderField[];
  setupSteps?: string[];
  singleton: boolean;
  gateway?: GatewayAdapter;
}

export function defineProvider(definition: PaymentProviderDefinition): PaymentProviderDefinition {
  for (const field of definition.fields) {
    if (field.type === 'secret' && field.public) {
      throw new Error(`[payments] ${definition.key}.${field.key}: حقل سرّي مايبقاش عام`);
    }
  }
  if (definition.kind === PaymentProviderKind.GATEWAY && !definition.gateway) {
    throw new Error(`[payments] ${definition.key}: بوابة من غير تنفيذ`);
  }
  if (definition.currencies?.some((code) => code !== code.toUpperCase())) {
    throw new Error(`[payments] ${definition.key}: العملات بحروف كبيرة (EGP)`);
  }
  return definition;
}

export const supportsCurrency = (definition: PaymentProviderDefinition, currency: string | null): boolean =>
  !definition.currencies || (currency !== null && definition.currencies.includes(currency.toUpperCase()));
