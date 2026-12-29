import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Coupon, CouponDocument } from '../schemas/coupon.schema';

@Injectable()
export class DeleteCouponService {
  constructor(@InjectModel(Coupon.name) private readonly model: Model<CouponDocument>) {}

  async execute(platformId: string, couponId: string): Promise<CouponDocument> {
    const coupon = Types.ObjectId.isValid(couponId)
      ? await this.model.findOneAndUpdate(
          { _id: new Types.ObjectId(couponId), platform: new Types.ObjectId(platformId), deleted: false },
          { $set: { deleted: true, active: false } },
          { new: true },
        )
      : null;

    if (!coupon) throw new NotFoundException('الكوبون غير موجود');
    return coupon;
  }
}
