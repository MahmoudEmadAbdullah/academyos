import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Subscription, SubscriptionDocument } from '../../subscriptions/schemas/subscription.schema';
import { AdminSubscriptionState, adminSubscriptionState, daysLeft, subscriptionFilterQuery } from '../utils/subscription-state.util';

export interface CurrentSubscriptionBrief {
  planKey: string;
  planName: { ar: string; en: string };
  state: AdminSubscriptionState;
  endsAt: Date;
  daysLeft: number;
}

@Injectable()
export class FindCurrentSubscriptionsService {
  constructor(@InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>) {}

  async execute(platformIds: string[]): Promise<Map<string, CurrentSubscriptionBrief>> {
    const valid = [...new Set(platformIds)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const now = new Date();
    const rows = await this.model
      .find({ ...subscriptionFilterQuery(null, now), platform: { $in: valid.map((id) => new Types.ObjectId(id)) } })
      .select('platform planSnapshot period endsAt')
      .lean();

    return new Map(
      rows.map((row) => [
        String(row.platform),
        {
          planKey: row.planSnapshot?.key ?? '',
          planName: row.planSnapshot?.name ?? { ar: '', en: '' },
          state: adminSubscriptionState(row, now),
          endsAt: row.endsAt,
          daysLeft: daysLeft(row.endsAt, now),
        },
      ]),
    );
  }
}
