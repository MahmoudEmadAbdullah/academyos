import { ForbiddenException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, EntitlementKey } from 'src/shared/constants';
import { QuotaBalance, QuotaBalanceDocument } from '../../quota-packs/schemas/quota-balance.schema';
import { UsageCounter, UsageCounterDocument } from '../schemas/usage-counter.schema';
import { ResolvedBilling, quotaCycle } from '../utils/resolve-entitlements.util';
import { UNLIMITED } from '@academyos/constants';
import { BillingErrorCode, EntitlementKind } from '@academyos/enums';

@Injectable()
export class ConsumeQuotaService {
  constructor(
    @InjectModel(UsageCounter.name) private readonly model: Model<UsageCounterDocument>,
    @InjectModel(QuotaBalance.name) private readonly balanceModel: Model<QuotaBalanceDocument>,
  ) {}

  async execute(platformId: string, billing: ResolvedBilling, key: EntitlementKey, amount = 1): Promise<void> {
    if (ENTITLEMENTS[key].kind !== EntitlementKind.QUOTA) {
      throw new InternalServerErrorException(`${key} مش حصّة`);
    }

    const limit = billing.values[key] as number;
    const now = new Date();
    const cycle = quotaCycle(now, billing);
    const exhausted = () =>
      new ForbiddenException({
        code: limit === 0 ? BillingErrorCode.FEATURE_NOT_AVAILABLE : BillingErrorCode.QUOTA_EXHAUSTED,
        message:
          limit === 0
            ? `«${ENTITLEMENTS[key].label.ar}» غير متاحة في باقتك الحالية.`
            : `استهلكت حصّة هذا الشهر من «${ENTITLEMENTS[key].label.ar}» (${limit}).`,
        details: { entitlement: key, plan: billing.planKey, limit, resetsAt: cycle.resetsAt, purchasable: limit !== 0 },
      });

    const platform = new Types.ObjectId(platformId);
    const takeExtra = async (): Promise<boolean> => {
      if (limit === 0) return false;
      const result = await this.balanceModel.updateOne(
        { platform, key, remaining: { $gte: amount } },
        { $inc: { remaining: -amount } },
      );
      return result.modifiedCount === 1;
    };

    if (!billing.active) {
      if (await takeExtra()) return;
      throw new ForbiddenException({
        code: BillingErrorCode.SUBSCRIPTION_REQUIRED,
        message: 'انتهت باقة منصّتك، وانتهت معها حصّتها الشهرية. يُرجى تجديد الاشتراك.',
        details: { entitlement: key, plan: billing.planKey },
      });
    }

    if (limit !== UNLIMITED && amount > limit) {
      if (await takeExtra()) return;
      throw exhausted();
    }

    const scope = {
      platform,
      key,
      periodStart: cycle.start,
    };

    try {
      await this.model.updateOne(
        limit === UNLIMITED ? scope : { ...scope, used: { $lte: limit - amount } },
        { $inc: { used: amount } },
        { upsert: true },
      );
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      if (await takeExtra()) return;
      throw exhausted();
    }
  }
}
