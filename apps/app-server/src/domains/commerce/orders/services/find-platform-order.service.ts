import { currentStaffScope, orderInScope } from 'src/shared/utils/staff-scope.util';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Order, OrderDocument } from '../schemas/order.schema';

@Injectable()
export class FindPlatformOrderService {
  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  async execute(platformId: string, id: string): Promise<OrderDocument> {
    const query = resolveIdQuery(id);
    const order = query
      ? await this.model.findOne({ ...query, platform: new Types.ObjectId(platformId) })
      : null;
    if (!order || !orderInScope(currentStaffScope(), order.snapshot)) throw new NotFoundException('الطلب غير موجود');
    return order;
  }

  async byCode(platformId: string, code: string, platformAccountId?: string): Promise<OrderDocument> {
    const order = await this.model.findOne({
      platform: new Types.ObjectId(platformId),
      code: code.trim().toUpperCase(),
      ...(platformAccountId ? { platformAccount: new Types.ObjectId(platformAccountId) } : {}),
    });
    if (!order) throw new NotFoundException('الطلب غير موجود');
    return order;
  }
}
