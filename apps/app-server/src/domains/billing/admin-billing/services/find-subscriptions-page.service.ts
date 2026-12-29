import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { Subscription, SubscriptionDocument } from '../../subscriptions/schemas/subscription.schema';
import {
  ADMIN_SUBSCRIPTION_FILTERS,
  AdminSubscriptionFilter,
  adminSubscriptionState,
  daysLeft,
  subscriptionFilterQuery,
} from '../utils/subscription-state.util';

export interface FindSubscriptionsPageInput {
  filter?: AdminSubscriptionFilter | null;
  plan?: string | null;
  platforms?: string[] | null;
  page?: number;
  limit?: number;
}

const MAX_LIMIT = 100;

@Injectable()
export class FindSubscriptionsPageService {
  constructor(@InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>) {}

  async execute(input: FindSubscriptionsPageInput) {
    const page = Math.max(1, Math.floor(input.page ?? 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(input.limit ?? 20)));
    const now = new Date();

    const scope: FilterQuery<SubscriptionDocument> = {};
    if (input.plan) scope['planSnapshot.key'] = String(input.plan).slice(0, 40);
    if (input.platforms) scope.platform = { $in: input.platforms.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id)) };

    const filter: FilterQuery<SubscriptionDocument> = { ...scope, ...subscriptionFilterQuery(input.filter, now) };

    const [rows, totalItems, all, ...counted] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.model.countDocuments(filter),
      this.model.countDocuments({ ...scope, ...subscriptionFilterQuery(null, now) }),
      ...ADMIN_SUBSCRIPTION_FILTERS.map((key) => this.model.countDocuments({ ...scope, ...subscriptionFilterQuery(key, now) })),
    ]);

    const data = rows.map((row) => ({
      _id: String(row._id),
      platform: String(row.platform),
      planKey: row.planSnapshot?.key ?? '',
      planName: row.planSnapshot?.name ?? { ar: '', en: '' },
      period: row.period ?? null,
      state: adminSubscriptionState(row, now),
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      daysLeft: daysLeft(row.endsAt, now),
      autoRenew: Boolean(row.autoRenew),
      source: row.source,
    }));

    const totalPages = Math.max(1, Math.ceil(totalItems / limit));
    return {
      data,
      counts: { all, ...Object.fromEntries(ADMIN_SUBSCRIPTION_FILTERS.map((key, index) => [key, counted[index]])) } as Record<
        'all' | AdminSubscriptionFilter,
        number
      >,
      pagination: { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    };
  }
}
