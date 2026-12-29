import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AffiliateCode, AffiliateCodeDocument } from '../../affiliates/schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../../affiliates/schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../../affiliates/schemas/affiliate-payout.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../../affiliates/schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../../affiliates/schemas/affiliate.schema';
import { COMMISSION_STATE_FIELDS, toStateRow } from '../../affiliates/services/find-affiliate-dashboard.service';
import { FindAffiliateProgramService } from '../../affiliates/services/find-affiliate-program.service';
import { commissionState, summarizeCommissions } from '../../affiliates/utils/commission.util';
import { FindAffiliatesPageService } from './find-affiliates-page.service';

const RECENT = 100;

@Injectable()
export class FindAffiliateDetailService {
  constructor(
    @InjectModel(Affiliate.name) private readonly model: Model<AffiliateDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliatePayout.name) private readonly payoutModel: Model<AffiliatePayoutDocument>,
    private readonly findAffiliatesPageService: FindAffiliatesPageService,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  async execute(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('المسوّق غير موجود');
    const affiliate = await this.model.findById(id).lean();
    if (!affiliate) throw new NotFoundException('المسوّق غير موجود');

    const [signups, converted, program, codes, referrals, commissions, allCommissions, payouts] = await Promise.all([
      this.referralModel.countDocuments({ affiliate: affiliate._id }),
      this.referralModel.countDocuments({ affiliate: affiliate._id, convertedAt: { $ne: null } }),
      this.findAffiliateProgramService.execute(),
      this.codeModel.find({ affiliate: affiliate._id }).sort({ createdAt: 1 }).lean(),
      this.referralModel.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).limit(RECENT).lean(),
      this.commissionModel.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).limit(RECENT).lean(),
      this.commissionModel.find({ affiliate: affiliate._id }).select(COMMISSION_STATE_FIELDS).lean(),
      this.payoutModel.find({ affiliate: affiliate._id }).sort({ createdAt: -1 }).limit(RECENT).lean(),
    ]);

    const users = await this.findAffiliatesPageService.identities([affiliate.user, ...referrals.map((row) => row.referred)]);
    const codeBy = new Map(codes.map((code) => [String(code._id), code.code]));
    const now = new Date();

    return {
      affiliate,
      user: users.get(String(affiliate.user)) ?? null,
      signups,
      converted,
      effective: { holdDays: affiliate.holdDays ?? program.holdDays, minPayoutMinor: affiliate.minPayoutMinor ?? program.minPayoutMinor },
      totals: summarizeCommissions(allCommissions.map(toStateRow), now),
      codes,
      referrals: referrals.map((row) => ({ referral: row, referred: users.get(String(row.referred)) ?? null, code: codeBy.get(String(row.code)) ?? '' })),
      commissions: commissions.map((row) => ({ commission: row, state: commissionState(toStateRow(row), now) })),
      payouts,
    };
  }
}
