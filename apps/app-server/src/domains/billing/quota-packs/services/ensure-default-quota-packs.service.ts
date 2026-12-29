import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_QUOTA_PACKS, QUOTA_PACK_ENTITLEMENTS } from 'src/shared/constants';
import { QuotaPack, QuotaPackDocument } from '../schemas/quota-pack.schema';

@Injectable()
export class EnsureDefaultQuotaPacksService {
  private readonly logger = new Logger(EnsureDefaultQuotaPacksService.name);

  constructor(@InjectModel(QuotaPack.name) private readonly model: Model<QuotaPackDocument>) {}

  async execute(): Promise<void> {
    const retired = await this.model.updateMany(
      { deleted: false, entitlement: { $nin: QUOTA_PACK_ENTITLEMENTS } },
      { $set: { deleted: true, active: false } },
    );
    if (retired.modifiedCount) this.logger.log(`quota packs retired (entitlement gone) · ${retired.modifiedCount}`);

    for (const seed of DEFAULT_QUOTA_PACKS) {
      const result = await this.model.updateOne(
        { key: seed.key, deleted: false, $or: [{ seedVersion: { $lt: seed.version } }, ...(seed.version > 1 ? [{ seedVersion: { $exists: false } }] : [])] },
        { $set: { name: seed.name, amount: seed.amount, priceMinor: seed.price * 100, seedVersion: seed.version } },
      );
      if (result.modifiedCount) this.logger.log(`✅ quota pack ${seed.key} reseeded to v${seed.version} · ${seed.amount} @ ${seed.price}`);
    }

    const known = new Set((await this.model.distinct('key')).map(String));
    const missing = DEFAULT_QUOTA_PACKS.filter((seed) => !known.has(seed.key));
    if (!missing.length) return;

    await this.model.insertMany(
      missing.map(({ version, price, ...seed }) => ({
        ...seed,
        priceMinor: price * 100,
        seedVersion: version,
        order: DEFAULT_QUOTA_PACKS.findIndex((entry) => entry.key === seed.key),
        active: true,
      })),
    );
    this.logger.log(`✅ quota packs seeded · ${missing.length}`);
  }
}
