import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ENTITLEMENTS, ENTITLEMENT_GROUPS, ENTITLEMENT_KEYS } from 'src/shared/constants';
import { EntitlementText, EntitlementTextDocument } from '../schemas/entitlement-text.schema';
import { EntitlementTextScope } from '@academyos/enums';

@Injectable()
export class EnsureEntitlementTextsService {
  private readonly logger = new Logger(EnsureEntitlementTextsService.name);

  constructor(@InjectModel(EntitlementText.name) private readonly model: Model<EntitlementTextDocument>) {}

  async execute(): Promise<void> {
    const seeds = [
      ...ENTITLEMENT_KEYS.map((key) => ({
        scope: EntitlementTextScope.ENTITLEMENT,
        key: key as string,
        label: ENTITLEMENTS[key].label,
        order: 0,
      })),
      ...Object.entries(ENTITLEMENT_GROUPS).map(([key, group]) => ({
        scope: EntitlementTextScope.GROUP,
        key,
        label: group.label,
        order: group.order,
      })),
    ];

    const result = await this.model.bulkWrite(
      seeds.map((seed) => ({
        updateOne: {
          filter: { scope: seed.scope, key: seed.key },
          update: { $setOnInsert: seed },
          upsert: true,
        },
      })),
    );
    if (result.upsertedCount) this.logger.log(`✅ entitlement texts seeded · ${result.upsertedCount}`);
  }
}
