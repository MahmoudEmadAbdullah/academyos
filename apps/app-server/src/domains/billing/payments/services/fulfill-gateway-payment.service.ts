import { HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { FindCurrentSubscriptionService } from '../../subscriptions/services/find-current-subscription.service';
import { SubscribeService } from '../../subscriptions/services/subscribe.service';
import { MoveWalletBalanceService } from '../../wallets/services/move-wallet-balance.service';
import { ResolvePlatformBillingService } from '../../entitlements/services/resolve-platform-billing.service';
import { BuyQuotaPackService } from '../../quota-packs/services/buy-quota-pack.service';
import { findBillingGateway } from '../gateways/billing-gateways';
import { Payment, PaymentDocument } from '../schemas/payment.schema';
import { PaymentPurpose, PaymentStatus, WalletReason } from '@academyos/enums';

export interface FulfillResult {
  payment: PaymentDocument;
  balanceMinor: number | null;
  subscribed: boolean;
  packAdded: number;
}

@Injectable()
export class FulfillGatewayPaymentService {
  private readonly logger = new Logger(FulfillGatewayPaymentService.name);

  constructor(
    @InjectModel(Payment.name) private readonly model: Model<PaymentDocument>,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly subscribeService: SubscribeService,
    private readonly findCurrentSubscriptionService: FindCurrentSubscriptionService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
    private readonly buyQuotaPackService: BuyQuotaPackService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
  ) {}

  async execute(paymentId: Types.ObjectId): Promise<FulfillResult | null> {
    const payment = await this.model.findOneAndUpdate(
      { _id: paymentId, status: PaymentStatus.PAID, fulfillmentClaimedAt: null },
      { $set: { fulfillmentClaimedAt: new Date() } },
      { new: true },
    );
    if (!payment?.user) return null;

    const gateway = payment.provider ? findBillingGateway(payment.provider) : null;
    const moved = await this.moveWalletBalanceService.credit({
      userId: String(payment.user),
      amountMinor: payment.amountMinor,
      reason: WalletReason.TOP_UP,
      idempotencyKey: `payment:${String(payment._id)}`,
      ref: { kind: 'payment', id: String(payment._id) },
      note: gateway?.name ?? '',
    });
    if (moved.transaction) payment.walletTransaction = moved.transaction._id as Types.ObjectId;

    let balanceMinor: number | null = moved.balanceMinor;
    let subscribed = false;
    let packAdded = 0;

    if (payment.purpose === PaymentPurpose.QUOTA_PACK && payment.pack) {
      const { pack } = payment;
      try {
        const billing = await this.resolvePlatformBillingService.execute({ _id: pack.platform });
        if (!billing.active) {
          payment.fulfillmentError = 'انتهى اشتراك المنصّة قبل تأكيد الدفع — المبلغ محفوظ في محفظتك.';
        } else {
          const result = await this.buyQuotaPackService.execute({
            platformId: String(pack.platform),
            payerId: String(payment.user),
            packKey: pack.key,
            billing,
          });
          packAdded = result.added;
          balanceMinor = result.balanceMinor;
        }
      } catch (error) {
        payment.fulfillmentError =
          error instanceof HttpException ? `${error.message} المبلغ محفوظ في محفظتك.` : 'تعذّر إضافة الحزمة — المبلغ محفوظ في محفظتك.';
        this.logger.warn(`payment ${String(payment._id)} paid, pack not added · ${(error as Error).message}`);
      }
    }

    if (payment.purpose === PaymentPurpose.SUBSCRIPTION && payment.intent) {
      const { intent } = payment;
      const current = await this.findCurrentSubscriptionService.execute(intent.platform);
      const overtaken =
        current && String(current._id) !== String(intent.subscription) && (current.createdAt ?? new Date(0)) > (payment.createdAt as Date);

      if (overtaken) {
        payment.fulfillmentError = 'تمّ تفعيل باقة على المنصّة بعد بدء هذا الدفع — المبلغ محفوظ في محفظتك.';
        if (intent.promo) await this.redeemPromoCodeService.release(String(intent.subscription));
      } else {
        try {
          const result = await this.subscribeService.execute({
            platformId: String(intent.platform),
            payerId: String(payment.user),
            planKey: intent.plan,
            period: intent.period,
            reservedSubscriptionId: intent.promo ? String(intent.subscription) : null,
            subscriptionId: String(intent.subscription),
            pricedAt: payment.createdAt ?? null,
          });
          payment.subscription = (result.subscription?._id as Types.ObjectId | undefined) ?? null;
          balanceMinor = result.balanceMinor ?? balanceMinor;
          subscribed = Boolean(result.subscription);
          if (!result.subscription) payment.fulfillmentError = 'سيسري التغيير عند نهاية الفترة الحالية — المبلغ محفوظ في محفظتك للتجديد.';
        } catch (error) {
          if (intent.promo) await this.redeemPromoCodeService.release(String(intent.subscription));
          payment.fulfillmentError =
            error instanceof HttpException ? `${error.message} المبلغ محفوظ في محفظتك.` : 'تعذّر تفعيل الباقة — المبلغ محفوظ في محفظتك.';
          this.logger.warn(`payment ${String(payment._id)} paid, subscription not activated · ${(error as Error).message}`);
        }
      }
    }

    payment.fulfilledAt = new Date();
    await payment.save();
    return { payment, balanceMinor, subscribed, packAdded };
  }
}
