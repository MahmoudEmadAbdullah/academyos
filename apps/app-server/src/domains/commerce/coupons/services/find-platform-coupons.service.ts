import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Coupon, CouponDocument } from '../schemas/coupon.schema';

@Injectable()
export class FindPlatformCouponsService {
  constructor(@InjectModel(Coupon.name) private readonly model: Model<CouponDocument>) {}

  async execute(platformId: string): Promise<CouponDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate({ path: 'offers', select: 'title', match: { deleted: false } });
  }
}
