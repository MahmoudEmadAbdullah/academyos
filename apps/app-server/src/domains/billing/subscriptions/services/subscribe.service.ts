import { planLabel } from 'src/shared/constants/billing-constants';
import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlanDocument } from '../../plans/schemas/plan.schema';
import { FindPlanByKeyService } from '../../plans/services/find-plan-by-key.service';
import { MoveWalletBalanceService } from '../../wallets/services/move-wallet-balance.service';
import { PromoCodeDocument } from '../../promo-codes/schemas/promo-code.schema';
import { QuotePromoCodeService, rejected } from '../../promo-codes/services/quote-promo-code.service';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { applyPromoCode } from '../../promo-codes/utils/promo-code.util';
import { Subscription, SubscriptionDocument } from '../schemas/subscription.schema';
import { QuoteCurrent, SubscriptionQuote, quoteSubscription } from '../utils/quote-subscription.util';
import { CURRENT_STATUSES } from './find-current-subscription.service';
import {
  PlanKind,
  QuoteKind,
  SubscriptionPeriod,
  SubscriptionSource,
  SubscriptionStatus,
  WalletReason,
} from '@academyos/enums';

export interface SubscribeInput {
  platformId: string;
  payerId: string;
  planKey: string;
  period: SubscriptionPeriod;
  code?: string | null;
  reservedSubscriptionId?: string | null;
  subscriptionId?: string | null;
  pricedAt?: Date | null;
}

export interface PricedQuote extends SubscriptionQuote {
  discountMinor: number;
  promoCode: string | null;
}

export interface SubscribeResult {
  quote: PricedQuote;
  subscription: SubscriptionDocument | null;
  balanceMinor: number | null;
}

@Injectable()
export class SubscribeService {
  private readonly logger = new Logger(SubscribeService.name);

  constructor(
    @InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>,
    private readonly findPlanByKeyService: FindPlanByKeyService,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly quotePromoCodeService: QuotePromoCodeService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
  ) {}

  async quote(
    platformId: string,
    planKey: string,
    period: SubscriptionPeriod,
    code?: string | null,
    reservedSubscriptionId?: string | null,
    pricedAt?: Date | null,
  ) {
    const plan = await this.paidPlan(planKey);
    const current = await this.current(platformId);
    const base = quoteSubscription({
      now: new Date(),
      creditAt: pricedAt,
      plan: { key: plan.key, order: plan.order, prices: plan.prices! },
      period,
      current: await this.toQuoteCurrent(current),
    });

    let promo: PromoCodeDocument | null = null;
    let quote: PricedQuote = { ...base, discountMinor: 0, promoCode: null };

    if (reservedSubscriptionId) {
      if (base.kind === QuoteKind.SCHEDULED) throw rejected('لا يُطبَّق كود الخصم على تغيير مؤجَّل لنهاية الفترة.');
      const reserved = await this.redeemPromoCodeService.findReservation(reservedSubscriptionId, platformId);
      if (!reserved) throw rejected('كود الخصم غير صالح أو انتهت صلاحيته.');
      const applied = applyPromoCode(reserved.promo.kind, reserved.promo.value, base.totalMinor);
      if (!applied) throw rejected('كود الخصم لا يُطبَّق على هذا المبلغ.');
      promo = reserved.promo;
      quote = { ...base, totalMinor: applied.amountMinor, discountMinor: applied.discountMinor, promoCode: promo.code };
    } else if (code?.trim()) {
      if (base.kind === QuoteKind.SCHEDULED) throw rejected('لا يُطبَّق كود الخصم على تغيير مؤجَّل لنهاية الفترة.');
      const applied = await this.quotePromoCodeService.execute({
        code,
        platformId,
        planKey: plan.key,
        period,
        amountMinor: base.totalMinor,
      });
      promo = applied.promo;
      quote = { ...base, totalMinor: applied.amountMinor, discountMinor: applied.discountMinor, promoCode: promo.code };
    }

    return { plan, current, promo, quote };
  }

  async execute(input: SubscribeInput): Promise<SubscribeResult> {
    const reservedId = input.reservedSubscriptionId ?? null;
    const { plan, current, promo, quote } = await this.quote(
      input.platformId,
      input.planKey,
      input.period,
      input.code,
      reservedId,
      input.pricedAt,
    );

    if (quote.kind === QuoteKind.SCHEDULED) {
      if (!current) throw new BadRequestException('لا يوجد اشتراك حالي لتأجيل التغيير عليه');
      current.nextPlan = { key: plan.key, period: input.period };
      current.autoRenew = true;
      await current.save();
      return { quote, subscription: null, balanceMinor: null };
    }

    const subscriptionId = new Types.ObjectId(reservedId ?? input.subscriptionId ?? undefined);

    if (reservedId) {
      await this.redeemPromoCodeService.settleDiscount(reservedId, quote.discountMinor);
    } else if (promo) {
      await this.redeemPromoCodeService.reserve({
        promoId: String(promo._id),
        code: promo.code,
        platformId: input.platformId,
        payerId: input.payerId,
        subscriptionId: String(subscriptionId),
        discountMinor: quote.discountMinor,
      });
    }

    const moved = await this.moveWalletBalanceService
      .debit({
        userId: input.payerId,
        amountMinor: quote.totalMinor,
        reason: WalletReason.SUBSCRIPTION,
        idempotencyKey: `subscription:${String(subscriptionId)}`,
        ref: { kind: 'subscription', id: String(subscriptionId) },
        note: promo ? `${planLabel(plan.name)} · ${promo.code}` : planLabel(plan.name),
      })
      .catch(async (error: Error) => {
        if (promo) await this.redeemPromoCodeService.release(String(subscriptionId));
        throw error;
      });

    const previousStatus = current?.status;
    try {
      if (current) {
        current.status = SubscriptionStatus.REPLACED;
        await current.save();
      }
      const subscription = await this.model.create({
        _id: subscriptionId,
        platform: new Types.ObjectId(input.platformId),
        payer: new Types.ObjectId(input.payerId),
        plan: plan._id,
        planSnapshot: { key: plan.key, name: plan.name, priceMinor: quote.priceMinor, currency: plan.currency },
        entitlements: plan.entitlements,
        status: SubscriptionStatus.ACTIVE,
        period: input.period,
        startsAt: quote.startsAt,
        endsAt: quote.endsAt,
        source: SubscriptionSource.OWNER,
        replaces: current?._id ?? null,
        promo: promo ? { code: promo.code, discountMinor: quote.discountMinor } : null,
      });
      return { quote, subscription, balanceMinor: moved.balanceMinor };
    } catch (error) {
      this.logger.error(`الاشتراك ${String(subscriptionId)} فشل بعد الخصم — بنرجّع المبلغ: ${(error as Error).message}`);
      if (current && previousStatus) {
        current.status = previousStatus;
        await current.save().catch(() => undefined);
      }
      if (promo) await this.redeemPromoCodeService.release(String(subscriptionId));
      await this.moveWalletBalanceService
        .credit({
          userId: input.payerId,
          amountMinor: quote.totalMinor,
          reason: WalletReason.REVERSAL,
          idempotencyKey: `reversal:${String(subscriptionId)}`,
          ref: { kind: 'subscription', id: String(subscriptionId) },
        })
        .catch((reversal: Error) =>
          this.logger.error(`⚠️ رجوع المبلغ فشل للاشتراك ${String(subscriptionId)}: ${reversal.message}`),
        );
      throw error;
    }
  }

  async setAutoRenew(platformId: string, autoRenew: boolean): Promise<SubscriptionDocument> {
    const current = await this.current(platformId);
    if (!current || current.status !== SubscriptionStatus.ACTIVE) {
      throw new NotFoundException('لا يوجد اشتراك مدفوع جارٍ لهذه المنصّة');
    }
    current.autoRenew = autoRenew;
    if (!autoRenew) current.nextPlan = null;
    return current.save();
  }

  private async paidPlan(planKey: string): Promise<PlanDocument> {
    const plan = await this.findPlanByKeyService.execute(planKey);
    if (!plan || plan.kind !== PlanKind.PAID || !plan.prices) throw new NotFoundException('الباقة غير موجودة');
    return plan;
  }

  private current(platformId: string): Promise<SubscriptionDocument | null> {
    if (!Types.ObjectId.isValid(platformId)) throw new NotFoundException('المنصّة غير موجودة');
    return this.model.findOne({ platform: new Types.ObjectId(platformId), status: { $in: CURRENT_STATUSES } }).exec();
  }

  private async toQuoteCurrent(current: SubscriptionDocument | null): Promise<QuoteCurrent | null> {
    if (!current || current.status !== SubscriptionStatus.ACTIVE) return null;
    const plan = await this.findPlanByKeyService.execute(current.planSnapshot.key);
    return {
      planKey: current.planSnapshot.key,
      planOrder: plan?.order ?? 0,
      priceMinor: Math.max(0, current.planSnapshot.priceMinor - (current.promo?.discountMinor ?? 0)),
      startsAt: current.startsAt,
      endsAt: current.endsAt,
    };
  }
}
