import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { LegalPage, LegalPageDocument } from 'src/domains/site/legal-pages/schemas/legal-page.schema';
import { AFFILIATE_PROGRAM_DEFAULTS, AFFILIATE_TERMS_PAGE_KEY } from 'src/shared/constants';
import { AffiliateProgram, AffiliateProgramDocument } from '../schemas/affiliate-program.schema';

@Injectable()
export class FindAffiliateProgramService {
  constructor(
    @InjectModel(AffiliateProgram.name) private readonly model: Model<AffiliateProgramDocument>,
    @InjectModel(LegalPage.name) private readonly legalModel: Model<LegalPageDocument>,
  ) {}

  async execute(): Promise<AffiliateProgramDocument> {
    return this.model.findOneAndUpdate(
      { key: 'default' },
      { $setOnInsert: { key: 'default', enabled: true, ...AFFILIATE_PROGRAM_DEFAULTS } },
      { upsert: true, new: true },
    ) as Promise<AffiliateProgramDocument>;
  }

  async termsUpdatedAt(): Promise<Date | null> {
    const page = await this.legalModel.findOne({ key: AFFILIATE_TERMS_PAGE_KEY }).select('contentUpdatedAt').lean();
    return page?.contentUpdatedAt ?? null;
  }
}
