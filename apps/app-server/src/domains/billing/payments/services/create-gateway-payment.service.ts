import { BadRequestException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, PAYMENT_CHECKOUT_TTL_MS, PERIOD_LABEL_AR, PAYMENT_MAX_PER_HOUR, TOPUP_MAX_MINOR, planLabel } from 'src/shared/constants';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { SubscribeService } from '../../subscriptions/services/subscribe.service';
import { safeReturnPath } from '../utils/return-path.util';
import { FindOrCreateWalletService } from '../../wallets/services/find-or-create-wallet.service';
import { findBillingGateway } from '../gateways/billing-gateways';
import { Payment, PaymentDocument, PaymentIntent, PaymentPack } from '../schemas/payment.schema';
import { ManageQuotaPacksService } from '../../quota-packs/services/manage-quota-packs.service';
import { ResolvePlatformBillingService } from '../../entitlements/services/resolve-platform-billing.service';
import { TOPUP_MIN_MINOR } from '@academyos/constants';
import {
  PaymentPurpose,
  PaymentSource,
  PaymentStatus,
  QuoteKind,
  SubscriptionPeriod,
} from '@academyos/enums';

export interface GatewayPaymentQuote {
  amountMinor: number;
  feeMinor: number;
  totalMinor: number;
  currency: string;
}

export interface CreateGatewayPaymentInput {
  userId: string;
  gateway: string;
  payer: { name: string; email: string | null; phone: string | null };
  amountMinor?: number | null;
  intent?: { platformId: string; plan: string; period: SubscriptionPeriod; code?: string | null } | null;
  pack?: { platformId: string; key: string } | null;
  returnPath?: string | null;
  appReturnUrl?: string | null;
  urls: { notification: (provider: string) => string; return: (provider: string) => string };
}

@Injectable()
export class CreateGatewayPaymentService {
  private readonly logger = new Logger(CreateGatewayPaymentService.name);

  constructor(
    @InjectModel(Payment.name) private readonly model: Model<PaymentDocument>,
    private readonly subscribeService: SubscribeService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
    private readonly findOrCreateWalletService: FindOrCreateWalletService,
    private readonly manageQuotaPacksService: ManageQuotaPacksService,
    private readonly resolvePlatformBillingService: ResolvePlatformBillingService,
  ) {}

  async quote(input: Pick<CreateGatewayPaymentInput, 'userId' | 'gateway' | 'amountMinor' | 'intent' | 'pack'>): Promise<GatewayPaymentQuote> {
    const gateway = this.gatewayOf(input.gateway);
    const { amountMinor } = input.intent
      ? await this.priceSubscription(input)
      : input.pack
        ? await this.pricePack(input)
        : { amountMinor: this.walletAmount(input.amountMinor) };
    const feeMinor = gateway.fee(amountMinor);
    return { amountMinor, feeMinor, totalMinor: amountMinor + feeMinor, currency: 'EGP' };
  }

  async execute(input: CreateGatewayPaymentInput): Promise<PaymentDocument> {
    const gateway = this.gatewayOf(input.gateway);

    const user = new Types.ObjectId(input.userId);
    const recent = await this.model.countDocuments({
      user,
      source: PaymentSource.GATEWAY,
      createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
    });
    if (recent >= PAYMENT_MAX_PER_HOUR) {
      throw new BadRequestException('أنشأت روابط دفع كثيرة خلال الساعة الأخيرة — يُرجى المحاولة لاحقًا');
    }

    const paymentId = new Types.ObjectId();
    const { amountMinor, intent, pack, label } = input.intent
      ? { ...(await this.reserveSubscription(input)), pack: null }
      : input.pack
        ? { ...(await this.pricePack(input)), intent: null }
        : { amountMinor: this.walletAmount(input.amountMinor), intent: null, pack: null, label: 'شحن محفظة أكاديمي أو إس' };

    const feeMinor = gateway.fee(amountMinor);
    const expiresAt = new Date(Date.now() + PAYMENT_CHECKOUT_TTL_MS);

    let payment: PaymentDocument;
    try {
      payment = await this.model.create({
        _id: paymentId,
        user,
        platform: intent?.platform ?? pack?.platform ?? null,
        source: PaymentSource.GATEWAY,
        purpose: intent ? PaymentPurpose.SUBSCRIPTION : pack ? PaymentPurpose.QUOTA_PACK : PaymentPurpose.WALLET,
        intent,
        pack,
        status: PaymentStatus.PENDING,
        amountMinor,
        feeMinor,
        totalMinor: amountMinor + feeMinor,
        currency: 'EGP',
        provider: gateway.key,
        expiresAt,
        returnPath: safeReturnPath(input.returnPath),
        appReturnUrl: input.appReturnUrl ?? null,
      });
    } catch (error) {
      if (intent?.promo) await this.redeemPromoCodeService.release(String(intent.subscription));
      throw error;
    }

    try {
      const checkout = await gateway.createCheckout({
        paymentId: String(payment._id),
        amountMinor,
        feeMinor,
        totalMinor: payment.totalMinor,
        currency: payment.currency,
        label,
        payer: input.payer,
        notificationUrl: input.urls.notification(gateway.key),
        returnUrl: input.urls.return(gateway.key),
        expiresAt,
      });
      payment.providerRef = checkout.providerRef || null;
      payment.checkoutUrl = checkout.url;
      return await payment.save();
    } catch (error) {
      this.logger.error(`${gateway.key} checkout failed · payment=${String(payment._id)} · ${(error as Error).message}`);
      payment.status = PaymentStatus.CANCELLED;
      payment.failureReason = 'تعذّر إنشاء رابط الدفع';
      await payment.save().catch(() => undefined);
      if (intent?.promo) await this.redeemPromoCodeService.release(String(intent.subscription));
      throw new ServiceUnavailableException('تعذّر الاتصال ببوابة الدفع — يُرجى المحاولة بعد قليل');
    }
  }

  private gatewayOf(key: string) {
    const gateway = findBillingGateway(key);
    if (!gateway?.configured()) throw new BadRequestException('الدفع الإلكتروني غير متاح حاليًا');
    return gateway;
  }

  private walletAmount(amountMinor: number | null | undefined): number {
    const amount = amountMinor ?? 0;
    if (!Number.isInteger(amount) || amount < TOPUP_MIN_MINOR) {
      throw new BadRequestException(`أقل مبلغ للشحن ${TOPUP_MIN_MINOR / 100} جنيه`);
    }
    if (amount > TOPUP_MAX_MINOR) throw new BadRequestException(`أقصى مبلغ للشحن في المرّة الواحدة ${TOPUP_MAX_MINOR / 100} جنيه`);
    return amount;
  }

  private async priceSubscription(input: Pick<CreateGatewayPaymentInput, 'userId' | 'intent'>) {
    const request = input.intent!;
    const { plan, promo, quote } = await this.subscribeService.quote(request.platformId, request.plan, request.period, request.code);
    if (quote.kind === QuoteKind.SCHEDULED) {
      throw new BadRequestException('هذا التغيير يسري عند نهاية الفترة الحالية ولا يحتاج إلى دفع الآن');
    }

    const wallet = await this.findOrCreateWalletService.execute(input.userId);
    const shortfall = quote.totalMinor - wallet.balanceMinor;
    if (shortfall <= 0) throw new BadRequestException('رصيد محفظتك يكفي — يمكنك الاشتراك مباشرةً');
    return { amountMinor: Math.max(shortfall, TOPUP_MIN_MINOR), plan, promo, quote };
  }

  private async pricePack(input: Pick<CreateGatewayPaymentInput, 'userId' | 'pack'>) {
    const request = input.pack!;
    const [found, billing, wallet] = await Promise.all([
      this.manageQuotaPacksService.findActiveByKey(request.key),
      this.resolvePlatformBillingService.execute({ _id: request.platformId }),
      this.findOrCreateWalletService.execute(input.userId),
    ]);
    if (!billing.active) throw new BadRequestException('يُرجى تجديد اشتراك المنصّة أولًا لشراء رصيد إضافي');
    const entitlement = found.entitlement;
    if (billing.values[entitlement] === 0) {
      throw new BadRequestException(`«${ENTITLEMENTS[entitlement].label.ar}» غير متاحة في باقتك الحالية.`);
    }

    const shortfall = found.priceMinor - wallet.balanceMinor;
    if (shortfall <= 0) throw new BadRequestException('رصيد محفظتك يكفي — يمكنك شراء الحزمة مباشرةً');
    const pack: PaymentPack = {
      platform: new Types.ObjectId(request.platformId),
      key: found.key,
      entitlement,
      name: { ar: found.name.ar, en: found.name.en || found.name.ar },
      amount: found.amount,
    };
    return { amountMinor: Math.max(shortfall, TOPUP_MIN_MINOR), pack, label: planLabel(found.name) };
  }

  private async reserveSubscription(input: CreateGatewayPaymentInput) {
    const request = input.intent!;
    const { amountMinor, plan, promo, quote } = await this.priceSubscription(input);

    const subscription = new Types.ObjectId();
    if (promo) {
      await this.redeemPromoCodeService.reserve({
        promoId: String(promo._id),
        code: promo.code,
        platformId: request.platformId,
        payerId: input.userId,
        subscriptionId: String(subscription),
        discountMinor: quote.discountMinor,
      });
    }

    const intent: PaymentIntent = {
      platform: new Types.ObjectId(request.platformId),
      plan: plan.key,
      period: request.period,
      subscription,
      promo: promo ? { code: promo.code, discountMinor: quote.discountMinor } : null,
    };
    return { amountMinor, intent, label: `${planLabel(plan.name)} — ${PERIOD_LABEL_AR[request.period]}` };
  }
}
