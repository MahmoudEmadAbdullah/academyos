import { registerEnumType } from '@nestjs/graphql';
import {
  BillingGatewayKey,
  BillingState,
  EntitlementKind,
  PaymentMethod,
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  PlanKind,
  PromoDiscountKind,
  PromoState,
  QuoteKind,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus,
  TransferMethodKind,
  WalletDirection,
  WalletReason,
} from '@academyos/enums';

registerEnumType(EntitlementKind, { name: 'BillingEntitlementKind' });
registerEnumType(BillingState, { name: 'BillingState' });
registerEnumType(PlanKind, { name: 'BillingPlanKind' });
registerEnumType(SubscriptionPeriod, { name: 'BillingPeriod' });
registerEnumType(WalletDirection, { name: 'BillingWalletDirection' });
registerEnumType(WalletReason, { name: 'BillingWalletReason' });
registerEnumType(TransferMethodKind, { name: 'BillingTransferMethodKind' });
registerEnumType(TopUpStatus, { name: 'BillingTopUpStatus' });
registerEnumType(TopUpPurpose, { name: 'BillingTopUpPurpose' });
registerEnumType(QuoteKind, { name: 'BillingQuoteKind' });
registerEnumType(PromoDiscountKind, { name: 'BillingPromoKind' });
registerEnumType(PromoState, { name: 'BillingPromoState' });
registerEnumType(PaymentSource, { name: 'BillingPaymentSource' });
registerEnumType(PaymentPurpose, { name: 'BillingPaymentPurpose' });
registerEnumType(PaymentStatus, { name: 'BillingPaymentStatus' });
registerEnumType(PaymentMethod, { name: 'BillingPaymentMethod' });
registerEnumType(BillingGatewayKey, { name: 'BillingGatewayKey' });
