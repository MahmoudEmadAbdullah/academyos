import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../schemas/order.schema';
import { OrderStatus } from '@academyos/enums';

const WINDOW_DAYS = 30;

@Injectable()
export class SummarizePlatformsRevenueService {
  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  async execute(platformIds: string[]): Promise<Map<string, number>> {
    if (!platformIds.length) return new Map();

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const rows = await this.model.aggregate<{ _id: Types.ObjectId; total: number }>([
      {
        $match: {
          platform: { $in: platformIds.map((id) => new Types.ObjectId(id)) },
          status: OrderStatus.PAID,
          paidAt: { $gte: since },
        },
      },
      { $group: { _id: '$platform', total: { $sum: '$snapshot.amountMinor' } } },
    ]);

    return new Map(rows.map((row) => [String(row._id), row.total]));
  }
}
