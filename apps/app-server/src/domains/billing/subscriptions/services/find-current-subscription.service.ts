import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Subscription, SubscriptionDocument } from '../schemas/subscription.schema';
import { SubscriptionStatus } from '@academyos/enums';

export const CURRENT_STATUSES = [SubscriptionStatus.TRIALING, SubscriptionStatus.ACTIVE];

@Injectable()
export class FindCurrentSubscriptionService {
  constructor(@InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>) {}

  execute(platformId: string | Types.ObjectId): Promise<SubscriptionDocument | null> {
    return this.model
      .findOne({ platform: new Types.ObjectId(String(platformId)), status: { $in: CURRENT_STATUSES } })
      .exec();
  }
}
