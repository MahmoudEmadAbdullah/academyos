import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { COMMUNITY_CATEGORY_SEEDS } from 'src/shared/constants';
import { CommunityCategory, CommunityCategoryDocument } from '../schemas';

@Injectable()
export class EnsureCommunitySeedsService implements OnModuleInit {
  private readonly logger = new Logger(EnsureCommunitySeedsService.name);

  constructor(@InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>) {}

  async onModuleInit(): Promise<void> {
    try {
      const result = await this.categoryModel.bulkWrite(
        COMMUNITY_CATEGORY_SEEDS.map((seed, index) => ({
          updateOne: {
            filter: { key: seed.key },
            update: { $setOnInsert: { ...seed, staffOnly: Boolean(seed.staffOnly), openToInactive: Boolean(seed.openToInactive), order: index, hidden: false } },
            upsert: true,
          },
        })),
      );
      if (result.upsertedCount) this.logger.log(`community categories seeded · ${result.upsertedCount}`);
    } catch (error) {
      this.logger.warn(`community seeds skipped · ${(error as Error).message}`);
    }
  }
}
