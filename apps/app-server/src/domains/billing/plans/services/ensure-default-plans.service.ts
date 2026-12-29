import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_PLANS, ENTITLEMENTS, PlanSeed } from 'src/shared/constants';
import { Subscription, SubscriptionDocument } from '../../subscriptions/schemas/subscription.schema';
import { buildPlanFeatures } from '../utils/build-plan-features.util';
import { Plan, PlanDocument } from '../schemas/plan.schema';
import { PlanKind, SubscriptionStatus } from '@academyos/enums';

@Injectable()
export class EnsureDefaultPlansService {
  private readonly logger = new Logger(EnsureDefaultPlansService.name);

  constructor(
    @InjectModel(Plan.name) private readonly model: Model<PlanDocument>,
    @InjectModel(Subscription.name) private readonly subscriptionModel: Model<SubscriptionDocument>,
  ) {}

  async execute(): Promise<void> {
    for (const seed of DEFAULT_PLANS) {
      const existing = await this.model.findOne({ key: seed.key, currency: null, deleted: false });
      if (existing) {
        if ((existing.seedVersion ?? 1) < seed.version) await this.reseed(existing, seed);
        continue;
      }

      await this.model.create({
        key: seed.key,
        kind: seed.kind,
        name: seed.name,
        description: seed.description,
        prices: seed.prices
          ? {
              monthly: seed.prices.monthly * 100,
              quarterly: seed.prices.quarterly * 100,
              yearly: seed.prices.yearly * 100,
            }
          : null,
        currency: null,
        entitlements: seed.entitlements,
        order: seed.order,
        recommended: seed.recommended,
        seedVersion: seed.version,
        features: buildPlanFeatures(seed.entitlements, (key) => ENTITLEMENTS[key].label),
      });
      this.logger.log(`✅ billing plan ${seed.key} created`);
    }

    await this.fillMissingFeatures();
  }

  private async reseed(plan: PlanDocument, seed: PlanSeed): Promise<void> {
    plan.name = seed.name;
    plan.description = seed.description;
    plan.entitlements = seed.entitlements;
    plan.markModified('entitlements');
    plan.features = buildPlanFeatures(seed.entitlements, (key) => ENTITLEMENTS[key].label);
    plan.seedVersion = seed.version;
    await plan.save();

    let trials = 0;
    if (plan.kind === PlanKind.TRIAL) {
      const result = await this.subscriptionModel.updateMany(
        { plan: plan._id, status: SubscriptionStatus.TRIALING },
        { $set: { entitlements: seed.entitlements } },
      );
      trials = result.modifiedCount;
    }
    this.logger.log(`✅ billing plan ${plan.key} reseeded to v${seed.version}${trials ? ` · ${trials} running trials updated` : ''}`);
  }

  private async fillMissingFeatures(): Promise<void> {
    const plans = await this.model.find({ deleted: false, $or: [{ features: { $exists: false } }, { features: { $size: 0 } }] });
    for (const plan of plans) {
      plan.features = buildPlanFeatures(plan.entitlements, (key) => ENTITLEMENTS[key].label);
      if (!plan.features.length) continue;
      await plan.save();
      this.logger.log(`✅ billing plan ${plan.key} features filled`);
    }
  }
}
