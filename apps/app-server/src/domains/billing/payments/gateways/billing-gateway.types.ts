import { BillingGatewayKey, PaymentMethod } from '@academyos/enums';

export interface BillingGatewayRequest {
  body: unknown;
  query: Record<string, unknown>;
  headers: Record<string, string | string[] | undefined>;
  rawBody: string | null;
}

export interface BillingGatewayEvent {
  paymentId: string | null;
  providerTransactionId: string;
  status: 'paid' | 'failed' | 'pending';
  totalMinor: number;
  currency: string;
  method: PaymentMethod | null;
  message: string | null;
  raw: unknown;
}

export interface BillingCheckoutInput {
  paymentId: string;
  amountMinor: number;
  feeMinor: number;
  totalMinor: number;
  currency: string;
  label: string;
  payer: { name: string; email: string | null; phone: string | null };
  notificationUrl: string;
  returnUrl: string;
  expiresAt: Date;
}

export interface BillingCheckout {
  url: string;
  providerRef: string;
}

export interface BillingGateway {
  key: BillingGatewayKey;
  name: string;
  currencies: string[];
  methods(): PaymentMethod[];
  configured(): boolean;
  fee(amountMinor: number): number;
  createCheckout(input: BillingCheckoutInput): Promise<BillingCheckout>;
  verifyWebhook(request: BillingGatewayRequest): boolean;
  parseWebhook(request: BillingGatewayRequest): BillingGatewayEvent | null;
  parseReturn(query: Record<string, unknown>): { paymentId: string | null; verified: boolean; event: BillingGatewayEvent | null };
  inquire(paymentId: string): Promise<BillingGatewayEvent | null>;
}
