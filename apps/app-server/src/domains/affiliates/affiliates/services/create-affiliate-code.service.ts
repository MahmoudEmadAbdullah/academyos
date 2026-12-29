import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PromoCode, PromoCodeDocument } from 'src/domains/billing/promo-codes/schemas/promo-code.schema';
import { AFFILIATE_CODE_LABEL_MAX, AFFILIATE_CODES_MAX } from 'src/shared/constants';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { isReservedAffiliateCode, normalizeAffiliateCode } from '../utils/affiliate-code.util';
import { AffiliateAccessService } from './affiliate-access.service';

@Injectable()
export class CreateAffiliateCodeService {
  constructor(
    @InjectModel(AffiliateCode.name) private readonly model: Model<AffiliateCodeDocument>,
    @InjectModel(PromoCode.name) private readonly promoModel: Model<PromoCodeDocument>,
    private readonly affiliateAccessService: AffiliateAccessService,
  ) {}

  async execute(userId: string, input: { code: string; label?: string | null }): Promise<AffiliateCodeDocument> {
    const affiliate = await this.affiliateAccessService.requireWritable(userId);

    const code = normalizeAffiliateCode(input.code);
    if (!code) throw new BadRequestException('يجب أن يتكوّن الكود من ٤ إلى ١٦ حرفًا إنجليزيًا أو رقمًا');
    if (isReservedAffiliateCode(code)) throw new BadRequestException('هذا الكود محجوز. يُرجى اختيار كود آخر.');

    const label = input.label?.trim().replace(/\s+/g, ' ') || null;
    if (label && label.length > AFFILIATE_CODE_LABEL_MAX) throw new BadRequestException(`يجب ألّا تزيد التسمية على ${AFFILIATE_CODE_LABEL_MAX} حرفًا`);

    const count = await this.model.countDocuments({ affiliate: affiliate._id });
    if (count >= AFFILIATE_CODES_MAX) throw new BadRequestException(`يمكنك إنشاء ${AFFILIATE_CODES_MAX} أكواد بحدّ أقصى`);

    const taken = () => new ConflictException('هذا الكود مستخدم بالفعل. يُرجى اختيار كود آخر.');
    if (await this.promoModel.exists({ code, deleted: false })) throw taken();
    try {
      return await this.model.create({ affiliate: affiliate._id, user: affiliate.user, code, active: true, label });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw taken();
      throw error;
    }
  }
}
