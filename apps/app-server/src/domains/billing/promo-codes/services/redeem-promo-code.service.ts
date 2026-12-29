import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PromoCode, PromoCodeDocument } from '../schemas/promo-code.schema';
import { PromoRedemption, PromoRedemptionDocument } from '../schemas/promo-redemption.schema';
import { rejected } from './quote-promo-code.service';

export interface ReservePromoCodeInput {
  promoId: string;
  code: string;
  platformId: string;
  payerId: string;
  subscriptionId: string;
  discountMinor: number;
}

const DUPLICATE_KEY = 11000;

@Injectable()
export class RedeemPromoCodeService {
  private readonly logger = new Logger(RedeemPromoCodeService.name);

  constructor(
    @InjectModel(PromoCode.name) private readonly model: Model<PromoCodeDocument>,
    @InjectModel(PromoRedemption.name) private readonly redemptionModel: Model<PromoRedemptionDocument>,
  ) {}

  async reserve(input: ReservePromoCodeInput): Promise<void> {
    const promo = new Types.ObjectId(input.promoId);
    const subscription = new Types.ObjectId(input.subscriptionId);

    try {
      await this.redemptionModel.create({
        promo,
        code: input.code,
        platform: new Types.ObjectId(input.platformId),
        payer: new Types.ObjectId(input.payerId),
        subscription,
        discountMinor: input.discountMinor,
      });
    } catch (error) {
      if ((error as { code?: number }).code === DUPLICATE_KEY) throw rejected('سبق استخدام كود الخصم لهذه المنصّة.');
      throw error;
    }

    const now = new Date();
    const claimed = await this.model.findOneAndUpdate(
      {
        _id: promo,
        deleted: false,
        active: true,
        $and: [
          { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
          { $or: [{ endsAt: null }, { endsAt: { $gt: now } }] },
          { $or: [{ maxUses: null }, { $expr: { $lt: ['$usedCount', '$maxUses'] } }] },
        ],
      },
      { $inc: { usedCount: 1 } },
    );

    if (!claimed) {
      await this.redemptionModel.deleteOne({ subscription });
      throw rejected('كود الخصم غير صالح أو انتهت صلاحيته.');
    }
  }

  async findReservation(subscriptionId: string, platformId: string): Promise<{ promo: PromoCodeDocument; discountMinor: number } | null> {
    if (!Types.ObjectId.isValid(subscriptionId)) return null;
    const redemption = await this.redemptionModel.findOne({
      subscription: new Types.ObjectId(subscriptionId),
      platform: new Types.ObjectId(platformId),
    });
    if (!redemption) return null;
    const promo = await this.model.findById(redemption.promo);
    return promo ? { promo, discountMinor: redemption.discountMinor } : null;
  }

  async settleDiscount(subscriptionId: string, discountMinor: number): Promise<void> {
    await this.redemptionModel.updateOne({ subscription: new Types.ObjectId(subscriptionId) }, { $set: { discountMinor } });
  }

  async release(subscriptionId: string): Promise<void> {
    try {
      const redemption = await this.redemptionModel.findOneAndDelete({ subscription: new Types.ObjectId(subscriptionId) });
      if (!redemption) return;
      await this.model.updateOne({ _id: redemption.promo, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
    } catch (error) {
      this.logger.error(`⚠️ إرجاع استخدام كود الخصم فشل للاشتراك ${subscriptionId}: ${(error as Error).message}`);
    }
  }
}
