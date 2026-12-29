import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { PromoCode, PromoCodeDocument } from 'src/domains/billing/promo-codes/schemas/promo-code.schema';
import { AFFILIATE_MIN_ACCOUNT_AGE_MS } from 'src/shared/constants';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { Affiliate, AffiliateDocument } from '../schemas/affiliate.schema';
import { generateAffiliateCode } from '../utils/affiliate-code.util';
import { FindAffiliateProgramService } from './find-affiliate-program.service';
import { AffiliateErrorCode } from '@academyos/enums';

interface JoiningUser {
  _id: Types.ObjectId;
  blocked?: boolean;
  deleted?: boolean;
  internal?: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt?: Date;
}

@Injectable()
export class JoinAffiliateService {
  private readonly logger = new Logger(JoinAffiliateService.name);

  constructor(
    @InjectModel(Affiliate.name) private readonly model: Model<AffiliateDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(PromoCode.name) private readonly promoModel: Model<PromoCodeDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  async execute(userId: string): Promise<AffiliateDocument> {
    const user = new Types.ObjectId(userId);
    const now = new Date();

    const existing = await this.model.findOne({ user });
    if (existing) {
      if (existing.status === 'closed') {
        throw new ForbiddenException({ code: AffiliateErrorCode.INACTIVE, message: 'تم إنهاء عضويتك في برنامج التسويق بالعمولة', details: { status: existing.status } });
      }
      existing.termsAcceptedAt = now;
      return existing.save();
    }

    const program = await this.findAffiliateProgramService.execute();
    if (!program.enabled) throw new ForbiddenException({ code: AffiliateErrorCode.PROGRAM_CLOSED, message: 'برنامج التسويق بالعمولة غير متاح حاليًا' });
    await this.assertEligible(user, now);

    let affiliate: AffiliateDocument;
    try {
      affiliate = await this.model.create({ user, status: 'active', rateBps: program.rateBps, termsAcceptedAt: now });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const row = await this.model.findOne({ user });
      if (!row) throw error;
      return row;
    }

    await this.createDefaultCode(affiliate);
    return affiliate;
  }

  private async assertEligible(user: Types.ObjectId, now: Date): Promise<void> {
    const row = await this.connection
      .model<JoiningUser>('User')
      .findById(user)
      .select('blocked deleted internal emailVerified phoneVerified createdAt')
      .lean<JoiningUser>();
    if (!row || row.deleted || row.blocked) throw new NotFoundException('الحساب غير موجود');

    const reject = (reason: string, message: string) => new ForbiddenException({ code: AffiliateErrorCode.NOT_ELIGIBLE, message, details: { reason } });
    if (row.internal) throw reject('internal', 'حسابات فريق أكاديمي أو إس لا تنضمّ إلى برنامج التسويق بالعمولة');
    if (!row.emailVerified && !row.phoneVerified) throw reject('unverified', 'يُرجى توثيق بريدك الإلكتروني أو رقم هاتفك قبل الانضمام');
    if (row.createdAt && now.getTime() - row.createdAt.getTime() < AFFILIATE_MIN_ACCOUNT_AGE_MS) {
      throw reject('account_age', 'يمكنك الانضمام إلى البرنامج بعد مرور يوم على إنشاء حسابك');
    }
  }

  private async createDefaultCode(affiliate: AffiliateDocument): Promise<void> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateAffiliateCode();
      if (await this.promoModel.exists({ code, deleted: false })) continue;
      try {
        await this.codeModel.create({ affiliate: affiliate._id, user: affiliate.user, code, active: true, label: null });
        return;
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) {
          this.logger.error(`الكود الأول للمسوّق ${String(affiliate._id)} فشل: ${(error as Error).message}`);
          return;
        }
      }
    }
  }
}
