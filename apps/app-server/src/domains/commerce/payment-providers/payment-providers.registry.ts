import { NotFoundException } from '@nestjs/common';
import { BANK_TRANSFER_PROVIDER, INSTAPAY_PROVIDER, WALLET_PROVIDER } from './manual/manual.providers';
import { PaymentProviderDefinition } from './payment-provider.types';
import { PAYMOB_PROVIDER } from './providers/paymob.provider';
import { PAYPAL_PROVIDER } from './providers/paypal.provider';
import { STRIPE_PROVIDER } from './providers/stripe.provider';
import { PaymentProviderKey } from '@academyos/enums';

export const PAYMENT_PROVIDERS: readonly PaymentProviderDefinition[] = [
  WALLET_PROVIDER,
  INSTAPAY_PROVIDER,
  PAYMOB_PROVIDER,
  STRIPE_PROVIDER,
  PAYPAL_PROVIDER,
  BANK_TRANSFER_PROVIDER,
];

const byKey = new Map(PAYMENT_PROVIDERS.map((provider) => [provider.key, provider]));

export function getProvider(key: PaymentProviderKey | string): PaymentProviderDefinition {
  const provider = byKey.get(key as PaymentProviderKey);
  if (!provider) throw new NotFoundException('طريقة الدفع غير معروفة');
  return provider;
}
