import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Subscription, SubscriptionDocument } from '../../subscriptions/schemas/subscription.schema';
import { subscriptionFilterQuery } from '../utils/subscription-state.util';

@Injectable()
export class CountSubscribersByPlanService {
  constructor(@InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>) {}

  async execute(): Promise<Map<string, number>> {
    const now = new Date();
    const rows = await this.model.aggregate<{ _id: string; count: number }>([
      { $match: { ...subscriptionFilterQuery(null, now), endsAt: { $gt: now } } },
      { $group: { _id: '$planSnapshot.key', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.count]));
  }
}
