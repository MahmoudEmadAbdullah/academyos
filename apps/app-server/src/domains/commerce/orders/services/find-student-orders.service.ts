import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Order, OrderDocument } from '../schemas/order.schema';

@Injectable()
export class FindStudentOrdersService {
  constructor(@InjectModel(Order.name) private readonly model: Model<OrderDocument>) {}

  execute(platformId: string, platformAccountId: string): Promise<OrderDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), platformAccount: new Types.ObjectId(platformAccountId) })
      .sort({ createdAt: -1 })
      .limit(50)
      .exec();
  }
}
