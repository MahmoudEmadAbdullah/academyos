import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Affiliate, AffiliateDocument } from '../schemas/affiliate.schema';
import { FindAffiliateProgramService } from './find-affiliate-program.service';
import { AffiliateErrorCode } from '@academyos/enums';

@Injectable()
export class AffiliateAccessService {
  constructor(
    @InjectModel(Affiliate.name) private readonly model: Model<AffiliateDocument>,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  find(userId: string): Promise<AffiliateDocument | null> {
    if (!Types.ObjectId.isValid(userId)) return Promise.resolve(null);
    return this.model.findOne({ user: new Types.ObjectId(userId) }).exec();
  }

  termsOutdated(affiliate: Pick<Affiliate, 'termsAcceptedAt'>, termsUpdatedAt: Date | null): boolean {
    return Boolean(termsUpdatedAt && affiliate.termsAcceptedAt.getTime() < termsUpdatedAt.getTime());
  }

  async requireWritable(userId: string): Promise<AffiliateDocument> {
    const affiliate = await this.find(userId);
    if (!affiliate) throw new NotFoundException({ code: AffiliateErrorCode.NOT_JOINED, message: 'لم تنضمّ إلى برنامج التسويق بالعمولة بعد' });
    if (affiliate.status !== 'active') {
      throw new ForbiddenException({ code: AffiliateErrorCode.INACTIVE, message: 'عضويتك في برنامج التسويق بالعمولة موقوفة', details: { status: affiliate.status } });
    }
    const termsUpdatedAt = await this.findAffiliateProgramService.termsUpdatedAt();
    if (this.termsOutdated(affiliate, termsUpdatedAt)) {
      throw new ForbiddenException({
        code: AffiliateErrorCode.TERMS_REQUIRED,
        message: 'تم تحديث شروط البرنامج. يُرجى الموافقة على الشروط الجديدة للمتابعة.',
        details: { termsUpdatedAt: termsUpdatedAt?.toISOString() ?? null },
      });
    }
    return affiliate;
  }
}
