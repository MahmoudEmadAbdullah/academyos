import { Injectable, Logger } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GrantPurchaseService } from 'src/domains/courses/access/services';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { Order, OrderDocument } from '../schemas/order.schema';
import { OrderEvents } from 'src/domains/events/events/emitters';
import { RedeemCouponService } from '../../coupons/services';
import { EntitlementScope, OfferScope, OrderStatus } from '@academyos/enums';

const ENTITLEMENT_SCOPE: Record<OfferScope, EntitlementScope> = {
  [OfferScope.COURSE]: EntitlementScope.COURSE,
  [OfferScope.BUNDLE]: EntitlementScope.COURSES,
  [OfferScope.ALL]: EntitlementScope.ALL,
};

@Injectable()
export class FulfillOrderService {
  private readonly logger = new Logger(FulfillOrderService.name);

  constructor(
    @InjectModel(Order.name) private readonly model: Model<OrderDocument>,
    private readonly grantPurchaseService: GrantPurchaseService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly orderEvents: OrderEvents,
    private readonly redeemCouponService: RedeemCouponService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(orderId: Types.ObjectId, event: { kind: string; note?: string | null; by?: Types.ObjectId | null }): Promise<OrderDocument | null> {
    const order = await this.model.findOneAndUpdate(
      { _id: orderId, status: { $nin: [OrderStatus.PAID, OrderStatus.REFUNDED] } },
      {
        $set: { status: OrderStatus.PAID, paidAt: new Date(), rejectionReason: null },
        $push: { events: { at: new Date(), kind: event.kind, note: event.note ?? null, by: event.by ?? null } },
      },
      { new: true },
    );
    if (!order) return null;

    const entitlement = await this.grantPurchaseService.execute({
      platform: order.platform,
      platformAccount: order.platformAccount,
      order: order._id as Types.ObjectId,
      scope: ENTITLEMENT_SCOPE[order.snapshot.scope],
      course: order.snapshot.course,
      courses: order.snapshot.courses ?? [],
      durationDays: order.snapshot.durationDays,
    });

    order.entitlement = entitlement._id as Types.ObjectId;
    await order.save();

    void this.redeemCouponService.execute({
      coupon: order.coupon,
      discountMinor: order.snapshot.discountMinor ?? 0,
      amountMinor: order.snapshot.amountMinor,
    });

    void this.sendStudentNoticeService.execute({
      platform: order.platform,
      platformAccount: order.platformAccount,
      copy: (locale) =>
        locale === 'en'
          ? {
              subject: 'Your subscription is active',
              title: 'Your subscription is active',
              lines: [`Payment for your order ${order.code} (${order.snapshot.title}) is confirmed.`, 'The content is available to you now — good luck!'],
              action: { label: 'Start learning', path: '/courses' },
            }
          : {
              subject: 'تم تفعيل اشتراكك',
              title: 'تم تفعيل اشتراكك',
              lines: [`تم تأكيد الدفع لطلبك ${order.code} (${order.snapshot.title}).`, 'المحتوى متاح لك الآن — بالتوفيق!'],
              action: { label: 'ابدأ التعلّم', path: '/courses' },
            },
    });

    this.logger.log(`💰 order paid · ${order.code} · ${order.snapshot.amountMinor} ${order.snapshot.currency}`);
    this.orderEvents.paid(order, event.by);
    this.notifyService.orderPaid(order, event.by);
    this.notifyService.studentOrderPaid(order);
    return order;
  }
}
