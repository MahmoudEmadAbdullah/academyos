import { currentStaffScope, ordersFilter } from 'src/shared/utils/staff-scope.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../schemas/order.schema';
import { OrderStatus } from '@academyos/enums';

export interface OrdersSummary {
  awaitingReview: number;
  paidCount: number;
  revenue30dMinor: number;
}

@Injectable()
export class SummarizePlatformOrdersService {
  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  awaitingReview(platformId: string): Promise<number> {
    return this.model.countDocuments({
      platform: new Types.ObjectId(platformId),
      status: OrderStatus.AWAITING_REVIEW,
      ...ordersFilter(currentStaffScope()),
    });
  }

  async execute(platformId: string): Promise<OrdersSummary> {
    const platform = new Types.ObjectId(platformId);
    const mine = ordersFilter(currentStaffScope());
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [awaitingReview, paidCount, revenue] = await Promise.all([
      this.model.countDocuments({ platform, status: OrderStatus.AWAITING_REVIEW, ...mine }),
      this.model.countDocuments({ platform, status: OrderStatus.PAID, ...mine }),
      this.model.aggregate<{ total: number }>([
        { $match: { platform, status: OrderStatus.PAID, paidAt: { $gte: since }, ...mine } },
        { $group: { _id: null, total: { $sum: '$snapshot.amountMinor' } } },
      ]),
    ]);

    return { awaitingReview, paidCount, revenue30dMinor: revenue[0]?.total ?? 0 };
  }
}
