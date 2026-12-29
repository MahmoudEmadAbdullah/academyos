import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlanByKeyService } from '../../plans/services';
import { Subscription, SubscriptionDocument } from '../schemas/subscription.schema';
import { CURRENT_STATUSES } from './find-current-subscription.service';
import { addMonths } from '../utils/quote-subscription.util';
import { PERIOD_MONTHS } from '@academyos/constants';
import {
  PlanKind,
  SubscriptionPeriod,
  SubscriptionSource,
  SubscriptionStatus,
} from '@academyos/enums';

export interface GrantSubscriptionInput {
  platformId: string;
  planKey: string;
  period: SubscriptionPeriod;
  adminId: string;
  payerId?: string | null;
  paymentId?: string | null;
  subscriptionId?: string | null;
}

@Injectable()
export class GrantSubscriptionService {
  constructor(
    @InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>,
    private readonly findPlanByKeyService: FindPlanByKeyService,
  ) {}

  async execute(input: GrantSubscriptionInput): Promise<SubscriptionDocument> {
    if (!Types.ObjectId.isValid(input.platformId)) throw new NotFoundException('المنصّة غير موجودة');
    const platform = new Types.ObjectId(input.platformId);

    const plan = await this.findPlanByKeyService.execute(input.planKey);
    if (!plan) throw new NotFoundException('الباقة غير موجودة');
    if (plan.kind !== PlanKind.PAID || !plan.prices) {
      throw new BadRequestException('لا يمكن تفعيل باقة التجربة يدويًّا');
    }

    const previous = await this.model.findOne({ platform, status: { $in: CURRENT_STATUSES } });
    const previousStatus = previous?.status;
    if (previous) {
      previous.status = SubscriptionStatus.REPLACED;
      await previous.save();
    }

    const startsAt = new Date();
    try {
      return await this.model.create({
        ...(input.subscriptionId ? { _id: new Types.ObjectId(input.subscriptionId) } : {}),
        platform,
        payer: input.payerId ? new Types.ObjectId(input.payerId) : null,
        plan: plan._id,
        planSnapshot: {
          key: plan.key,
          name: plan.name,
          priceMinor: plan.prices[input.period],
          currency: plan.currency,
        },
        entitlements: plan.entitlements,
        status: SubscriptionStatus.ACTIVE,
        period: input.period,
        startsAt,
        endsAt: addMonths(startsAt, PERIOD_MONTHS[input.period]),
        source: SubscriptionSource.ADMIN,
        grantedBy: new Types.ObjectId(input.adminId),
        replaces: previous?._id ?? null,
        payment: input.paymentId ? new Types.ObjectId(input.paymentId) : null,
      });
    } catch (error) {
      if (previous && previousStatus) {
        previous.status = previousStatus;
        await previous.save().catch(() => undefined);
      }
      throw error;
    }
  }
}
