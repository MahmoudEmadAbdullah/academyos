import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LegalPage, LegalPageDocument } from '../schemas/legal-page.schema';
import { PRIVACY_SEED } from '../seeds/privacy.seed';
import { TERMS_SEED } from '../seeds/terms.seed';
import { AFFILIATE_SEED } from '../seeds/affiliate.seed';

const SEEDS = [PRIVACY_SEED, TERMS_SEED, AFFILIATE_SEED];

@Injectable()
export class EnsureDefaultLegalPagesService {
  private readonly logger = new Logger(EnsureDefaultLegalPagesService.name);

  constructor(@InjectModel(LegalPage.name) private readonly model: Model<LegalPageDocument>) {}

  async execute(): Promise<void> {
    const known = new Set((await this.model.distinct('key')).map(String));
    const missing = SEEDS.filter((seed) => !known.has(seed.key));
    if (!missing.length) return;
    await this.model.insertMany(missing.map((seed) => ({ ...seed, contentUpdatedAt: new Date() })));
    this.logger.log(`✅ site legal pages seeded · ${missing.map((seed) => seed.key).join(', ')}`);
  }
}
