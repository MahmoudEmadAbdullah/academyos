import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { publicReviewerName } from 'src/domains/courses/reviews/utils/course-rating.util';
import { AFFILIATE_PAGE_MAX, AFFILIATE_PAGE_SIZE } from 'src/shared/constants';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../schemas/affiliate-payout.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { commissionState } from '../utils/commission.util';
import { AffiliateAccessService } from './affiliate-access.service';
import { toStateRow } from './find-affiliate-dashboard.service';
import { AffiliateCommissionState } from '@academyos/constants';

export interface PageInput {
  page?: number | null;
  limit?: number | null;
}

export type AffiliateReferralStatus = 'registered' | 'converted' | 'review';

export const pageOf = (input: PageInput) => {
  const page = Math.max(1, Math.floor(input.page ?? 1));
  const limit = Math.min(AFFILIATE_PAGE_MAX, Math.max(1, Math.floor(input.limit ?? AFFILIATE_PAGE_SIZE)));
  return { page, limit, skip: (page - 1) * limit };
};

export const paginationOf = (page: number, limit: number, totalItems: number) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return { page, limit, totalItems, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
};

@Injectable()
export class FindAffiliateRecordsService {
  constructor(
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliatePayout.name) private readonly payoutModel: Model<AffiliatePayoutDocument>,
    private readonly affiliateAccessService: AffiliateAccessService,
  ) {}

  async referrals(userId: string, input: PageInput) {
    const affiliate = await this.affiliateAccessService.find(userId);
    const { page, limit, skip } = pageOf(input);
    if (!affiliate) return { data: [], pagination: paginationOf(page, limit, 0) };

    const filter = { affiliate: affiliate._id };
    const [rows, total] = await Promise.all([
      this.referralModel
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate<{ referred: { _id: Types.ObjectId; fullname?: string } | null }>({ path: 'referred', select: 'fullname' })
        .populate<{ code: { _id: Types.ObjectId; code: string } | null }>({ path: 'code', select: 'code' })
        .lean(),
      this.referralModel.countDocuments(filter),
    ]);

    const commissions = await this.commissionModel
      .find({ referral: { $in: rows.map((row) => row._id) }, reversedAt: null })
      .select('referral amountMinor')
      .lean();
    const earnedBy = new Map<string, number>();
    for (const row of commissions) earnedBy.set(String(row.referral), (earnedBy.get(String(row.referral)) ?? 0) + row.amountMinor);

    const data = rows.map((row) => ({
      _id: row._id,
      name: publicReviewerName(row.referred?.fullname) ?? '',
      code: row.code?.code ?? '',
      via: row.via,
      status: (row.review === 'flagged' ? 'review' : row.convertedAt ? 'converted' : 'registered') as AffiliateReferralStatus,
      commissionMinor: earnedBy.get(String(row._id)) ?? 0,
      createdAt: row.createdAt ?? null,
      convertedAt: row.convertedAt ?? null,
    }));
    return { data, pagination: paginationOf(page, limit, total) };
  }

  async commissions(userId: string, input: PageInput) {
    const affiliate = await this.affiliateAccessService.find(userId);
    const { page, limit, skip } = pageOf(input);
    if (!affiliate) return { data: [], pagination: paginationOf(page, limit, 0) };

    const filter = { affiliate: affiliate._id };
    const [rows, total] = await Promise.all([
      this.commissionModel
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate<{ referral: { _id: Types.ObjectId; referred?: { fullname?: string } | null } | null }>({
          path: 'referral',
          select: 'referred',
          populate: { path: 'referred', select: 'fullname' },
        })
        .lean(),
      this.commissionModel.countDocuments(filter),
    ]);
    const now = new Date();
    const data = rows.map((row) => ({
      _id: row._id,
      kind: row.kind,
      state: commissionState(toStateRow(row), now) as AffiliateCommissionState,
      name: publicReviewerName(row.referral?.referred?.fullname) ?? '',
      amountMinor: row.amountMinor,
      rateBps: row.rateBps,
      holdUntil: row.holdUntil,
      reverseReason: row.reverseReason ?? null,
      createdAt: row.createdAt ?? null,
    }));
    return { data, pagination: paginationOf(page, limit, total) };
  }

  async payouts(userId: string, input: PageInput) {
    const affiliate = await this.affiliateAccessService.find(userId);
    const { page, limit, skip } = pageOf(input);
    if (!affiliate) return { data: [], pagination: paginationOf(page, limit, 0) };

    const filter = { affiliate: affiliate._id, status: { $ne: 'cancelled' } };
    const [rows, total] = await Promise.all([
      this.payoutModel.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
      this.payoutModel.countDocuments(filter),
    ]);
    return { data: rows, pagination: paginationOf(page, limit, total) };
  }
}
