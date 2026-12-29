import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AFFILIATE_HOLD_DAYS_MAX, AFFILIATE_MIN_PAYOUT_MAX_MINOR, AFFILIATE_RATE_BPS_MAX, AFFILIATE_REASON_MAX, AFFILIATE_REASON_MIN } from 'src/shared/constants';
import { AffiliateCode, AffiliateCodeDocument } from '../../affiliates/schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../../affiliates/schemas/affiliate-commission.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../../affiliates/schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../../affiliates/schemas/affiliate.schema';
import { ReverseAffiliateCommissionService } from '../../affiliates/services/reverse-affiliate-commission.service';
import { AffiliateStatus } from '@academyos/constants';

export interface SetAffiliateStatusInput {
  id: string;
  status: AffiliateStatus;
  reason: string;
  forfeit?: boolean | null;
}

export interface UpdateAffiliateTermsInput {
  id: string;
  rateBps?: number | null;
  holdDays?: number | null;
  minPayoutMinor?: number | null;
}

export const assertReason = (raw: string | null | undefined): string => {
  const reason = raw?.trim().replace(/\s+/g, ' ') ?? '';
  if (reason.length < AFFILIATE_REASON_MIN || reason.length > AFFILIATE_REASON_MAX) {
    throw new BadRequestException(`يُرجى كتابة السبب (من ${AFFILIATE_REASON_MIN} إلى ${AFFILIATE_REASON_MAX} حرف)`);
  }
  return reason;
};

@Injectable()
export class ManageAffiliateService {
  constructor(
    @InjectModel(Affiliate.name) private readonly model: Model<AffiliateDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    private readonly reverseAffiliateCommissionService: ReverseAffiliateCommissionService,
  ) {}

  async setStatus(input: SetAffiliateStatusInput, adminId: string): Promise<AffiliateDocument> {
    const reason = assertReason(input.reason);
    const affiliate = await this.find(input.id);
    if (affiliate.status === 'closed') throw new ConflictException('عضوية هذا المسوّق منتهية ولا يمكن تغييرها');
    if (affiliate.status === input.status) return affiliate;

    const updated = await this.model.findOneAndUpdate(
      { _id: affiliate._id, status: affiliate.status },
      { $set: { status: input.status, statusReason: reason, statusBy: new Types.ObjectId(adminId), statusAt: new Date() } },
      { new: true },
    );
    if (!updated) throw new ConflictException('تغيّرت حالة المسوّق للتو. يُرجى إعادة المحاولة.');

    if (input.status === 'active') {
      const clear = await this.referralModel.find({ affiliate: affiliate._id, review: 'clear' }).select('_id').lean();
      await this.commissionModel.updateMany(
        { affiliate: affiliate._id, blocked: true, reversedAt: null, referral: { $in: clear.map((row) => row._id) } },
        { $set: { blocked: false } },
      );
    }

    if (input.status === 'closed') {
      await this.codeModel.updateMany({ affiliate: affiliate._id }, { $set: { active: false } });
      if (input.forfeit) {
        const open = await this.commissionModel.find({ affiliate: affiliate._id, kind: 'earned', reversedAt: null, payout: null }).select('_id').lean();
        for (const row of open) await this.reverseAffiliateCommissionService.execute(row._id, 'admin', adminId);
      }
    }
    return updated;
  }

  async updateTerms(input: UpdateAffiliateTermsInput): Promise<AffiliateDocument> {
    const affiliate = await this.find(input.id);
    const set: Partial<Affiliate> = {};
    if (input.rateBps !== undefined && input.rateBps !== null) {
      if (!Number.isInteger(input.rateBps) || input.rateBps < 0 || input.rateBps > AFFILIATE_RATE_BPS_MAX) {
        throw new BadRequestException(`يجب أن تكون النسبة بين 0 و${AFFILIATE_RATE_BPS_MAX / 100}٪`);
      }
      set.rateBps = input.rateBps;
    }
    if (input.holdDays !== undefined) {
      if (input.holdDays !== null && (!Number.isInteger(input.holdDays) || input.holdDays < 0 || input.holdDays > AFFILIATE_HOLD_DAYS_MAX)) {
        throw new BadRequestException(`يجب أن تكون مدّة التعليق بين 0 و${AFFILIATE_HOLD_DAYS_MAX} يومًا`);
      }
      set.holdDays = input.holdDays;
    }
    if (input.minPayoutMinor !== undefined) {
      if (input.minPayoutMinor !== null && (!Number.isInteger(input.minPayoutMinor) || input.minPayoutMinor < 100 || input.minPayoutMinor > AFFILIATE_MIN_PAYOUT_MAX_MINOR)) {
        throw new BadRequestException('الحدّ الأدنى للسحب غير صالح');
      }
      set.minPayoutMinor = input.minPayoutMinor;
    }
    if (!Object.keys(set).length) return affiliate;
    return (await this.model.findByIdAndUpdate(affiliate._id, { $set: set }, { new: true }))!;
  }

  async reverseCommission(commissionId: string, adminId: string) {
    if (!Types.ObjectId.isValid(commissionId)) throw new NotFoundException('العمولة غير موجودة');
    const outcome = await this.reverseAffiliateCommissionService.execute(commissionId, 'admin', adminId);
    if (outcome === 'none') throw new ConflictException('لا يمكن إلغاء هذه العمولة');
    return outcome;
  }

  private async find(id: string): Promise<AffiliateDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('المسوّق غير موجود');
    const row = await this.model.findById(id);
    if (!row) throw new NotFoundException('المسوّق غير موجود');
    return row;
  }
}
