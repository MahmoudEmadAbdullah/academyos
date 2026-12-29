import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { createHash } from 'crypto';
import { Model } from 'mongoose';
import { AFFILIATE_CLICKS_PER_IP_DAY } from 'src/shared/constants';
import { AffiliateClick, AffiliateClickDocument } from '../schemas/affiliate-click.schema';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { Affiliate, AffiliateDocument } from '../schemas/affiliate.schema';
import { normalizeAffiliateCode } from '../utils/affiliate-code.util';
import { cairoDay } from 'src/shared/utils/cairo-day.util';

@Injectable()
export class RecordAffiliateClickService {
  private readonly logger = new Logger(RecordAffiliateClickService.name);

  constructor(
    @InjectModel(AffiliateClick.name) private readonly model: Model<AffiliateClickDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(Affiliate.name) private readonly affiliateModel: Model<AffiliateDocument>,
  ) {}

  async execute(rawCode: string, ip: string | null): Promise<void> {
    try {
      const code = normalizeAffiliateCode(rawCode);
      if (!code || !ip) return;
      const now = new Date();
      const day = cairoDay(now);
      const ipHash = createHash('sha256').update(ip).digest('hex');
      if ((await this.model.countDocuments({ ipHash, day })) >= AFFILIATE_CLICKS_PER_IP_DAY) return;

      const row = await this.codeModel.findOne({ code, active: true }).select('affiliate').lean();
      if (!row) return;
      if (!(await this.affiliateModel.exists({ _id: row.affiliate, status: 'active' }))) return;

      await this.model.updateOne(
        { code: row._id, day, ipHash },
        { $setOnInsert: { affiliate: row.affiliate, createdAt: now } },
        { upsert: true },
      );
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return;
      this.logger.warn(`زيارة رابط إحالة ماتسجّلتش: ${(error as Error).message}`);
    }
  }
}
