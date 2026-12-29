import { Global, Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SendBillingEmailService } from './emails/send-billing-email.service';
import { Plan, PlanSchema } from './plans/schemas/plan.schema';
import {
  EnsureDefaultPlansService,
  FindPlanByKeyService,
  FindPlansService,
  UpdatePlanService,
} from './plans/services';
import { Subscription, SubscriptionSchema } from './subscriptions/schemas/subscription.schema';
import {
  FindCurrentSubscriptionService,
  GrantSubscriptionService,
  RunSubscriptionRenewalsService,
  StartTrialService,
  SubscribeService,
} from './subscriptions/services';
import { EntitlementOverride, EntitlementOverrideSchema } from './entitlements/schemas/entitlement-override.schema';
import { EntitlementText, EntitlementTextSchema } from './entitlements/schemas/entitlement-text.schema';
import { UsageCounter, UsageCounterSchema } from './entitlements/schemas/usage-counter.schema';
import {
  CheckEntitlementService,
  ConsumeQuotaService,
  EnsureEntitlementTextsService,
  EntitlementMeters,
  FindEntitlementCatalogService,
  FindPlatformUsageService,
  ManageEntitlementOverridesService,
  MeterQuotaService,
  PlatformEntitlementsService,
  ResolvePlatformBillingService,
  UpdateEntitlementTextService,
} from './entitlements/services';
import { UserWallet, UserWalletSchema } from './wallets/schemas/user-wallet.schema';
import { WalletTransaction, WalletTransactionSchema } from './wallets/schemas/wallet-transaction.schema';
import {
  FindOrCreateWalletService,
  FindWalletTransactionsService,
  MoveWalletBalanceService,
} from './wallets/services';
import { TransferMethod, TransferMethodSchema } from './transfer-methods/schemas/transfer-method.schema';
import { EnsureDefaultTransferMethodsService, ManageTransferMethodsService } from './transfer-methods/services';
import { QuotaBalance, QuotaBalanceSchema } from './quota-packs/schemas/quota-balance.schema';
import { QuotaPack, QuotaPackSchema } from './quota-packs/schemas/quota-pack.schema';
import { QuotaPackPurchase, QuotaPackPurchaseSchema } from './quota-packs/schemas/quota-pack-purchase.schema';
import { BuyQuotaPackService, EnsureDefaultQuotaPacksService, ManageQuotaPacksService } from './quota-packs/services';
import { PromoAttempt, PromoAttemptSchema } from './promo-codes/schemas/promo-attempt.schema';
import { PromoCode, PromoCodeSchema } from './promo-codes/schemas/promo-code.schema';
import { PromoRedemption, PromoRedemptionSchema } from './promo-codes/schemas/promo-redemption.schema';
import { QuotePromoCodeService, RedeemPromoCodeService } from './promo-codes/services';
import { TopUpRequest, TopUpRequestSchema } from './top-ups/schemas/top-up-request.schema';
import {
  CreateTopUpRequestService,
  FindTopUpRequestsService,
  ReviewTopUpRequestService,
} from './top-ups/services';
import { Payment, PaymentSchema } from './payments/schemas/payment.schema';
import { PaymentEvent, PaymentEventSchema } from './payments/schemas/payment-event.schema';
import {
  ApplyPaymentEventService,
  CreateGatewayPaymentService,
  FindPaymentsService,
  FulfillGatewayPaymentService,
  ReconcilePaymentsService,
  RecordAdminPaymentService,
  RecordPaymentEventService,
  RecordTransferPaymentService,
} from './payments/services';

const services = [
  QuotePromoCodeService,
  RedeemPromoCodeService,
  MeterQuotaService,
  BuyQuotaPackService,
  EnsureDefaultQuotaPacksService,
  ManageQuotaPacksService,
  EnsureDefaultTransferMethodsService,
  EnsureEntitlementTextsService,
  FindEntitlementCatalogService,
  UpdateEntitlementTextService,
  PlatformEntitlementsService,
  SendBillingEmailService,
  EnsureDefaultPlansService,
  FindPlanByKeyService,
  FindPlansService,
  FindCurrentSubscriptionService,
  GrantSubscriptionService,
  StartTrialService,
  CheckEntitlementService,
  ConsumeQuotaService,
  EntitlementMeters,
  FindPlatformUsageService,
  ResolvePlatformBillingService,
  UpdatePlanService,
  RunSubscriptionRenewalsService,
  SubscribeService,
  ManageEntitlementOverridesService,
  FindOrCreateWalletService,
  FindWalletTransactionsService,
  MoveWalletBalanceService,
  ManageTransferMethodsService,
  CreateTopUpRequestService,
  FindTopUpRequestsService,
  ReviewTopUpRequestService,
  CreateGatewayPaymentService,
  RecordPaymentEventService,
  FulfillGatewayPaymentService,
  ApplyPaymentEventService,
  RecordAdminPaymentService,
  RecordTransferPaymentService,
  FindPaymentsService,
  ReconcilePaymentsService,
];

@Global()
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Plan.name, schema: PlanSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
      { name: EntitlementOverride.name, schema: EntitlementOverrideSchema },
      { name: UsageCounter.name, schema: UsageCounterSchema },
      { name: EntitlementText.name, schema: EntitlementTextSchema },
      { name: UserWallet.name, schema: UserWalletSchema },
      { name: WalletTransaction.name, schema: WalletTransactionSchema },
      { name: TransferMethod.name, schema: TransferMethodSchema },
      { name: TopUpRequest.name, schema: TopUpRequestSchema },
      { name: QuotaPack.name, schema: QuotaPackSchema },
      { name: QuotaBalance.name, schema: QuotaBalanceSchema },
      { name: QuotaPackPurchase.name, schema: QuotaPackPurchaseSchema },
      { name: PromoCode.name, schema: PromoCodeSchema },
      { name: PromoRedemption.name, schema: PromoRedemptionSchema },
      { name: PromoAttempt.name, schema: PromoAttemptSchema },
      { name: Payment.name, schema: PaymentSchema },
      { name: PaymentEvent.name, schema: PaymentEventSchema },
    ]),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class BillingDomainModule implements OnModuleInit {
  constructor(
    private readonly ensureDefaultPlansService: EnsureDefaultPlansService,
    private readonly ensureEntitlementTextsService: EnsureEntitlementTextsService,
    private readonly ensureDefaultTransferMethodsService: EnsureDefaultTransferMethodsService,
    private readonly ensureDefaultQuotaPacksService: EnsureDefaultQuotaPacksService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.ensureEntitlementTextsService.execute();
    await this.ensureDefaultPlansService.execute();
    await this.ensureDefaultTransferMethodsService.execute();
    await this.ensureDefaultQuotaPacksService.execute();
  }
}
