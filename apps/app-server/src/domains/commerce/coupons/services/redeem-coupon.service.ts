import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Coupon, CouponDocument } from '../schemas/coupon.schema';

export interface CouponUse {
  coupon: Types.ObjectId | null | undefined;
  discountMinor: number;
  amountMinor: number;
}

@Injectable()
export class RedeemCouponService {
  private readonly logger = new Logger(RedeemCouponService.name);

  constructor(@InjectModel(Coupon.name) private readonly model: Model<CouponDocument>) {}

  async execute(use: CouponUse): Promise<void> {
    await this.bump(use, 1);
  }

  async revert(use: CouponUse): Promise<void> {
    await this.bump(use, -1);
  }

  private async bump(use: CouponUse, sign: 1 | -1): Promise<void> {
    if (!use.coupon) return;
    try {
      await this.model.updateOne(
        { _id: use.coupon },
        { $inc: { usedCount: sign, discountMinor: sign * use.discountMinor, revenueMinor: sign * use.amountMinor } },
      );
    } catch (error) {
      this.logger.warn(`coupon counters not updated · ${String(use.coupon)} · ${(error as Error).message}`);
    }
  }
}
