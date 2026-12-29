import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AffiliateClick, AffiliateClickDocument } from '../schemas/affiliate-click.schema';
import { AffiliateCode, AffiliateCodeDocument } from '../schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../schemas/affiliate-payout.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { AffiliateDocument } from '../schemas/affiliate.schema';
import { summarizeCommissions, type CommissionTotals } from '../utils/commission.util';
import { AffiliateAccessService } from './affiliate-access.service';
import { FindAffiliateProgramService } from './find-affiliate-program.service';

export interface AffiliateCodeStats {
  _id: Types.ObjectId;
  code: string;
  label: string | null;
  active: boolean;
  createdAt?: Date;
  clicks: number;
  signups: number;
  converted: number;
}

export const COMMISSION_STATE_FIELDS = 'amountMinor holdUntil blocked reversedAt payout paidOutAt';

export const toStateRow = (row: { amountMinor: number; holdUntil: Date; blocked: boolean; reversedAt?: Date | null; payout?: unknown; paidOutAt?: Date | null }) => ({
  amountMinor: row.amountMinor,
  holdUntil: row.holdUntil,
  blocked: row.blocked,
  reversedAt: row.reversedAt ?? null,
  payoutStatus: row.paidOutAt ? ('paid' as const) : row.payout ? ('requested' as const) : null,
});

@Injectable()
export class FindAffiliateDashboardService {
  constructor(
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateClick.name) private readonly clickModel: Model<AffiliateClickDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliatePayout.name) private readonly payoutModel: Model<AffiliatePayoutDocument>,
    private readonly affiliateAccessService: AffiliateAccessService,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
  ) {}

  async execute(userId: string) {
    const [program, termsUpdatedAt, affiliate] = await Promise.all([
      this.findAffiliateProgramService.execute(),
      this.findAffiliateProgramService.termsUpdatedAt(),
      this.affiliateAccessService.find(userId),
    ]);
    if (!affiliate) return { program, termsUpdatedAt, affiliate: null, termsOutdated: false, totals: null, codes: [], openPayout: null, minPayoutMinor: program.minPayoutMinor, holdDays: program.holdDays };

    const [totals, codes, openPayout] = await Promise.all([
      this.totals(affiliate),
      this.codes(affiliate),
      this.payoutModel.findOne({ affiliate: affiliate._id, status: 'requested' }).lean(),
    ]);
    return {
      program,
      termsUpdatedAt,
      affiliate,
      termsOutdated: this.affiliateAccessService.termsOutdated(affiliate, termsUpdatedAt),
      totals,
      codes,
      openPayout,
      minPayoutMinor: affiliate.minPayoutMinor ?? program.minPayoutMinor,
      holdDays: affiliate.holdDays ?? program.holdDays,
    };
  }

  private async totals(affiliate: AffiliateDocument): Promise<CommissionTotals> {
    const rows = await this.commissionModel.find({ affiliate: affiliate._id }).select(COMMISSION_STATE_FIELDS).lean();
    return summarizeCommissions(rows.map(toStateRow), new Date());
  }

  private async codes(affiliate: AffiliateDocument): Promise<AffiliateCodeStats[]> {
    const codes = await this.codeModel.find({ affiliate: affiliate._id }).sort({ createdAt: 1 }).lean();
    const [clicks, referrals] = await Promise.all([
      this.clickModel.aggregate<{ _id: Types.ObjectId; count: number }>([{ $match: { affiliate: affiliate._id } }, { $group: { _id: '$code', count: { $sum: 1 } } }]),
      this.referralModel.aggregate<{ _id: Types.ObjectId; signups: number; converted: number }>([
        { $match: { affiliate: affiliate._id } },
        { $group: { _id: '$code', signups: { $sum: 1 }, converted: { $sum: { $cond: [{ $ne: ['$convertedAt', null] }, 1, 0] } } } },
      ]),
    ]);
    const clickBy = new Map(clicks.map((row) => [String(row._id), row.count]));
    const referralBy = new Map(referrals.map((row) => [String(row._id), row]));
    return codes.map((code) => ({
      _id: code._id,
      code: code.code,
      label: code.label ?? null,
      active: code.active,
      createdAt: code.createdAt,
      clicks: clickBy.get(String(code._id)) ?? 0,
      signups: referralBy.get(String(code._id))?.signups ?? 0,
      converted: referralBy.get(String(code._id))?.converted ?? 0,
    }));
  }
}
