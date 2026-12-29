import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PROMO_ATTEMPT_WINDOW_SEC, PROMO_MAX_FAILED_ATTEMPTS } from 'src/shared/constants';
import { PromoAttempt, PromoAttemptDocument } from '../schemas/promo-attempt.schema';
import { PromoCode, PromoCodeDocument } from '../schemas/promo-code.schema';
import { PromoRedemption, PromoRedemptionDocument } from '../schemas/promo-redemption.schema';
import { applyPromoCode, isPromoCode, normalizePromoCode, promoCovers, promoState } from '../utils/promo-code.util';
import { BillingErrorCode, PromoState, SubscriptionPeriod } from '@academyos/enums';

export interface QuotePromoCodeInput {
  code: string;
  platformId: string;
  planKey: string;
  period: SubscriptionPeriod;
  amountMinor: number;
}

export interface PromoCodeQuote {
  promo: PromoCodeDocument;
  discountMinor: number;
  amountMinor: number;
}

@Injectable()
export class QuotePromoCodeService {
  constructor(
    @InjectModel(PromoCode.name) private readonly model: Model<PromoCodeDocument>,
    @InjectModel(PromoRedemption.name) private readonly redemptionModel: Model<PromoRedemptionDocument>,
    @InjectModel(PromoAttempt.name) private readonly attemptModel: Model<PromoAttemptDocument>,
  ) {}

  async execute(input: QuotePromoCodeInput): Promise<PromoCodeQuote> {
    const platform = new Types.ObjectId(input.platformId);
    await this.assertNotLocked(platform);

    const code = normalizePromoCode(input.code);
    const promo = isPromoCode(code) ? await this.model.findOne({ code, deleted: false }) : null;

    if (!promo || promoState(promo, new Date()) !== PromoState.ACTIVE) {
      await this.attemptModel.create({ platform });
      throw rejected('كود الخصم غير صالح أو انتهت صلاحيته.');
    }

    if (!promoCovers(promo, input.planKey, input.period)) {
      throw rejected('كود الخصم لا يُطبَّق على هذه الباقة أو مدّة الاشتراك.');
    }

    if (await this.redemptionModel.exists({ promo: promo._id, platform })) {
      throw rejected('سبق استخدام كود الخصم لهذه المنصّة.');
    }

    const quote = applyPromoCode(promo.kind, promo.value, input.amountMinor);
    if (!quote) throw rejected('كود الخصم لا يُطبَّق على هذا المبلغ.');

    return { promo, ...quote };
  }

  private async assertNotLocked(platform: Types.ObjectId): Promise<void> {
    const since = new Date(Date.now() - PROMO_ATTEMPT_WINDOW_SEC * 1000);
    const failed = await this.attemptModel.countDocuments({ platform, at: { $gte: since } });
    if (failed < PROMO_MAX_FAILED_ATTEMPTS) return;
    throw new HttpException(
      { code: BillingErrorCode.PROMO_CODE_INVALID, message: 'محاولات كثيرة لإدخال كود الخصم. يُرجى المحاولة لاحقًا.' },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

export const rejected = (message: string) =>
  new BadRequestException({ code: BillingErrorCode.PROMO_CODE_INVALID, message });
