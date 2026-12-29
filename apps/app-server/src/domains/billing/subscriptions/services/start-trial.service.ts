import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TRIAL_DAYS } from 'src/shared/constants';
import { FindPlanByKeyService } from '../../plans/services';
import { Subscription, SubscriptionDocument } from '../schemas/subscription.schema';
import { PlanKey, SubscriptionSource, SubscriptionStatus } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class StartTrialService {
  private readonly logger = new Logger(StartTrialService.name);

  constructor(
    @InjectModel(Subscription.name) private readonly model: Model<SubscriptionDocument>,
    private readonly findPlanByKeyService: FindPlanByKeyService,
  ) {}

  async execute(platformId: string | Types.ObjectId, ownerId: string | null): Promise<SubscriptionDocument | null> {
    try {
      const platform = new Types.ObjectId(String(platformId));
      if (await this.model.exists({ platform })) return null;

      const plan = await this.findPlanByKeyService.execute(PlanKey.TRIAL);
      if (!plan) {
        this.logger.error('باقة التجربة مش موجودة — المنصّة اتعملت من غير اشتراك');
        return null;
      }

      const startsAt = new Date();
      return await this.model.create({
        platform,
        payer: ownerId ? new Types.ObjectId(ownerId) : null,
        plan: plan._id,
        planSnapshot: { key: plan.key, name: plan.name, priceMinor: 0, currency: plan.currency },
        entitlements: plan.entitlements,
        status: SubscriptionStatus.TRIALING,
        period: null,
        startsAt,
        endsAt: new Date(startsAt.getTime() + TRIAL_DAYS * DAY_MS),
        source: SubscriptionSource.SYSTEM,
      });
    } catch (error) {
      this.logger.error(`فشل بدء التجربة للمنصّة ${String(platformId)}: ${(error as Error).message}`);
      return null;
    }
  }
}
