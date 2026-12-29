import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlanByKeyService } from '../../plans/services';
import { FindCurrentSubscriptionService } from '../../subscriptions/services';
import { EntitlementOverride, EntitlementOverrideDocument } from '../schemas/entitlement-override.schema';
import { ResolvedBilling, resolveBilling } from '../utils/resolve-entitlements.util';
import { PlanKey } from '@academyos/enums';

export interface BillablePlatform {
  _id: Types.ObjectId | string;
  createdAt?: Date;
}

@Injectable()
export class ResolvePlatformBillingService {
  constructor(
    @InjectModel(EntitlementOverride.name) private readonly overrideModel: Model<EntitlementOverrideDocument>,
    private readonly findCurrentSubscriptionService: FindCurrentSubscriptionService,
    private readonly findPlanByKeyService: FindPlanByKeyService,
  ) {}

  async execute(platform: BillablePlatform): Promise<ResolvedBilling> {
    const platformId = new Types.ObjectId(String(platform._id));

    const [subscription, overrides] = await Promise.all([
      this.findCurrentSubscriptionService.execute(platformId),
      this.overrideModel.find({ platform: platformId }).lean(),
    ]);

    const launchAt = readLaunchAt();
    const trial = !subscription && launchAt ? await this.findPlanByKeyService.execute(PlanKey.TRIAL) : null;

    return resolveBilling({
      now: new Date(),
      subscription,
      overrides,
      legacy: {
        platformCreatedAt: platform.createdAt ?? new Date(0),
        launchAt,
        trial: trial ? { name: trial.name, entitlements: trial.entitlements } : null,
      },
    });
  }
}

function readLaunchAt(): Date | null {
  const raw = process.env.BILLING_LAUNCH_AT?.trim();
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}
