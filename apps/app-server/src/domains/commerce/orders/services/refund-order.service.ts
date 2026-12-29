import { BadRequestException, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { GrantPurchaseService } from 'src/domains/courses/access/services';
import { OrderDocument } from '../schemas/order.schema';
import { FindPlatformOrderService } from './find-platform-order.service';
import { OrderEvents } from 'src/domains/events/events/emitters';
import { RedeemCouponService } from '../../coupons/services';
import { OrderStatus } from '@academyos/enums';

@Injectable()
export class RefundOrderService {
  constructor(
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly grantPurchaseService: GrantPurchaseService,
    private readonly orderEvents: OrderEvents,
    private readonly redeemCouponService: RedeemCouponService,
  ) {}

  async execute(platformId: string, orderId: string, userId: string, reason: string): Promise<OrderDocument> {
    const order = await this.findPlatformOrderService.execute(platformId, orderId);
    if (order.status !== OrderStatus.PAID) throw new BadRequestException('يمكن استرداد الطلبات المدفوعة فقط');

    await this.grantPurchaseService.revoke(order._id as Types.ObjectId);

    order.status = OrderStatus.REFUNDED;
    order.refundReason = reason.trim() || null;
    order.events.push({ at: new Date(), kind: 'refunded', note: order.refundReason, by: new Types.ObjectId(userId) });
    const saved = await order.save();
    void this.redeemCouponService.revert({
      coupon: saved.coupon,
      discountMinor: saved.snapshot.discountMinor ?? 0,
      amountMinor: saved.snapshot.amountMinor,
    });
    this.orderEvents.refunded(saved, userId);
    return saved;
  }
}
