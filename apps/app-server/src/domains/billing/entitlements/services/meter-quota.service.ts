import { ForbiddenException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, EntitlementKey } from 'src/shared/constants';
import { QuotaBalance, QuotaBalanceDocument } from '../../quota-packs/schemas/quota-balance.schema';
import { UsageCounter, UsageCounterDocument } from '../schemas/usage-counter.schema';
import { ResolvedBilling, quotaCycle } from '../utils/resolve-entitlements.util';
import { splitCharge } from '../utils/split-charge.util';
import { UNLIMITED } from '@academyos/constants';
import { BillingErrorCode, EntitlementKind } from '@academyos/enums';

export interface QuotaStatus {
  limit: number;
  used: number;
  extra: number;
  remaining: number | null;
  resetsAt: Date;
}

@Injectable()
export class MeterQuotaService {
  constructor(
    @InjectModel(UsageCounter.name) private readonly counterModel: Model<UsageCounterDocument>,
    @InjectModel(QuotaBalance.name) private readonly balanceModel: Model<QuotaBalanceDocument>,
  ) {}

  async status(platformId: string, billing: ResolvedBilling, key: EntitlementKey): Promise<QuotaStatus> {
    this.assertQuota(key);
    const cycle = quotaCycle(new Date(), billing);
    const platform = new Types.ObjectId(platformId);
    const [counter, balance] = await Promise.all([
      this.counterModel.findOne({ platform, key, periodStart: cycle.start }).lean(),
      this.balanceModel.findOne({ platform, key }).lean(),
    ]);

    const limit = billing.values[key] as number;
    const extra = limit === 0 ? 0 : (balance?.remaining ?? 0);
    if (!billing.active) {
      return { limit, used: limit === UNLIMITED ? 0 : limit, extra, remaining: extra, resetsAt: billing.endsAt ?? cycle.resetsAt };
    }
    const spent = counter?.used ?? 0;
    const used = limit === UNLIMITED ? spent : Math.min(spent, limit);
    return {
      limit,
      used,
      extra,
      remaining: limit === UNLIMITED ? null : Math.max(0, limit - used) + extra,
      resetsAt: cycle.resetsAt,
    };
  }

  async assertAvailable(platformId: string, billing: ResolvedBilling, key: EntitlementKey): Promise<void> {
    const status = await this.status(platformId, billing, key);
    if (status.remaining === null || status.remaining > 0) return;

    const label = ENTITLEMENTS[key].label.ar;
    throw new ForbiddenException({
      code: status.limit === 0 ? BillingErrorCode.FEATURE_NOT_AVAILABLE : BillingErrorCode.QUOTA_EXHAUSTED,
      message:
        status.limit === 0
          ? `«${label}» غير متاحة في باقتك الحالية.`
          : `استهلكت رصيدك من «${label}» لهذا الشهر (${status.limit}).`,
      details: {
        entitlement: key,
        plan: billing.planKey,
        limit: status.limit,
        resetsAt: status.resetsAt,
        purchasable: status.limit !== 0,
      },
    });
  }

  async settle(platformId: string, billing: ResolvedBilling, key: EntitlementKey, amount: number): Promise<void> {
    this.assertQuota(key);
    if (!Number.isInteger(amount) || amount < 1) return;

    const limit = billing.values[key] as number;
    const platform = new Types.ObjectId(platformId);
    const scope = { platform, key, periodStart: quotaCycle(new Date(), billing).start };

    const counter = await this.counterModel.findOneAndUpdate(scope, { $inc: { used: amount } }, { new: true, upsert: true });
    if (limit === UNLIMITED) return;

    const { fromExtra } = splitCharge(limit, counter.used - amount, amount);
    if (fromExtra > 0) {
      await this.balanceModel.updateOne({ platform, key }, [
        { $set: { remaining: { $max: [0, { $subtract: ['$remaining', fromExtra] }] } } },
      ]);
      await this.counterModel.updateOne(scope, { $min: { used: limit } });
    }
  }

  private assertQuota(key: EntitlementKey): void {
    if (ENTITLEMENTS[key].kind !== EntitlementKind.QUOTA) throw new InternalServerErrorException(`${key} مش حصّة`);
  }
}
