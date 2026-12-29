import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, ENTITLEMENT_KEYS, EntitlementDefinition, EntitlementKey, EntitlementValue } from 'src/shared/constants';
import { QuotaBalance, QuotaBalanceDocument } from '../../quota-packs/schemas/quota-balance.schema';
import { UsageCounter, UsageCounterDocument } from '../schemas/usage-counter.schema';
import { ResolvedBilling, quotaCycle } from '../utils/resolve-entitlements.util';
import { EntitlementMeters } from './entitlement-meters.service';
import { EntitlementKind } from '@academyos/enums';

export interface EntitlementUsage {
  key: EntitlementKey;
  definition: EntitlementDefinition;
  value: EntitlementValue;
  used: number | null;
  extra: number | null;
}

@Injectable()
export class FindPlatformUsageService {
  constructor(
    @InjectModel(UsageCounter.name) private readonly counterModel: Model<UsageCounterDocument>,
    @InjectModel(QuotaBalance.name) private readonly balanceModel: Model<QuotaBalanceDocument>,
    private readonly meters: EntitlementMeters,
  ) {}

  async execute(platformId: string, billing: ResolvedBilling): Promise<EntitlementUsage[]> {
    const counters = await this.counterModel
      .find({ platform: new Types.ObjectId(platformId), periodStart: quotaCycle(new Date(), billing).start })
      .lean();
    const consumed = new Map(counters.map((counter) => [counter.key, counter.used]));
    const balances = await this.balanceModel.find({ platform: new Types.ObjectId(platformId) }).lean();
    const bought = new Map(balances.map((row) => [row.key, row.remaining]));

    return Promise.all(
      ENTITLEMENT_KEYS.map(async (key) => {
        const definition: EntitlementDefinition = ENTITLEMENTS[key];
        let used: number | null = null;

        if (definition.kind === EntitlementKind.QUOTA) {
          const value = billing.values[key] as number;
          used = !billing.active && value > 0 ? value : (consumed.get(key) ?? 0);
        }
        if (definition.kind === EntitlementKind.LIMIT) {
          const meter = this.meters.get(key);
          used = meter ? await meter(platformId).catch(() => null) : null;
        }

        const extra = definition.kind === EntitlementKind.QUOTA ? (bought.get(key) ?? 0) : null;
        return { key, definition, value: billing.values[key], used, extra };
      }),
    );
  }
}
