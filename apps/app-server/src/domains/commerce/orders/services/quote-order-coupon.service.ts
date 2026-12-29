import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ResolveCouponService, ResolvedCoupon } from '../../coupons/services';
import { Order, OrderDocument } from '../schemas/order.schema';
import { offerPrice, PricedOffer } from '../../offers/utils/offer-price.util';
import { OrderStatus } from '@academyos/enums';

@Injectable()
export class QuoteOrderCouponService {
  constructor(
    @InjectModel(Order.name) private readonly model: Model<OrderDocument>,
    private readonly resolveCouponService: ResolveCouponService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
    offer: { _id: unknown } & PricedOffer,
    code: string,
  ): Promise<ResolvedCoupon> {
    const current = offerPrice(offer);
    const resolved = await this.resolveCouponService.execute(platformId, code, {
      _id: offer._id,
      priceMinor: current.priceMinor,
    });

    const used = await this.model.exists({
      platform: new Types.ObjectId(platformId),
      platformAccount: new Types.ObjectId(platformAccountId),
      coupon: resolved.coupon._id,
      status: { $in: [OrderStatus.PAID, OrderStatus.AWAITING_REVIEW] },
    });
    if (used) {
      throw new BadRequestException({ code: 'COUPON_ALREADY_USED', message: 'سبق أن استخدمت هذا الكوبون' });
    }

    return resolved;
  }
}
