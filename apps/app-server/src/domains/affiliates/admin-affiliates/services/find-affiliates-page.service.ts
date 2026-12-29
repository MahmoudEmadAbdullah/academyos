import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import { AffiliateCode, AffiliateCodeDocument } from '../../affiliates/schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../../affiliates/schemas/affiliate-commission.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../../affiliates/schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../../affiliates/schemas/affiliate.schema';
import { COMMISSION_STATE_FIELDS, toStateRow } from '../../affiliates/services/find-affiliate-dashboard.service';
import { pageOf, paginationOf } from '../../affiliates/services/find-affiliate-records.service';
import { normalizeAffiliateCode } from '../../affiliates/utils/affiliate-code.util';
import { summarizeCommissions } from '../../affiliates/utils/commission.util';
import { AFFILIATE_STATUSES, AffiliateStatus } from '@academyos/constants';

export interface FindAffiliatesPageInput {
  status?: AffiliateStatus | null;
  search?: string | null;
  page?: number | null;
  limit?: number | null;
}

export interface AffiliateIdentity {
  _id: Types.ObjectId;
  fullname?: string;
  email?: string | null;
  phone?: string | null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

@Injectable()
export class FindAffiliatesPageService {
  constructor(
    @InjectModel(Affiliate.name) private readonly model: Model<AffiliateDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(input: FindAffiliatesPageInput) {
    const { page, limit, skip } = pageOf(input);
    const filter: FilterQuery<AffiliateDocument> = input.status ? { status: input.status } : {};

    const search = input.search?.trim().slice(0, 120);
    if (search) {
      const code = normalizeAffiliateCode(search);
      const pattern = new RegExp(escapeRegex(search), 'i');
      const [byCode, users] = await Promise.all([
        code ? this.codeModel.find({ code }).select('affiliate').lean() : [],
        this.connection.model('User').find({ $or: [{ fullname: pattern }, { email: pattern }, { phone: pattern }] }).select('_id').limit(200).lean<{ _id: Types.ObjectId }[]>(),
      ]);
      filter.$or = [{ _id: { $in: byCode.map((row) => row.affiliate) } }, { user: { $in: users.map((row) => row._id) } }];
    }

    const [rows, totalItems, grouped] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
      this.model.countDocuments(filter),
      this.model.aggregate<{ _id: AffiliateStatus; count: number }>([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

    const ids = rows.map((row) => row._id);
    const [users, referrals, commissions] = await Promise.all([
      this.identities(rows.map((row) => row.user)),
      this.referralModel.aggregate<{ _id: Types.ObjectId; signups: number; converted: number }>([
        { $match: { affiliate: { $in: ids } } },
        { $group: { _id: '$affiliate', signups: { $sum: 1 }, converted: { $sum: { $cond: [{ $ne: ['$convertedAt', null] }, 1, 0] } } } },
      ]),
      this.commissionModel.find({ affiliate: { $in: ids } }).select(`affiliate ${COMMISSION_STATE_FIELDS}`).lean(),
    ]);
    const referralBy = new Map(referrals.map((row) => [String(row._id), row]));
    const now = new Date();

    const counts = Object.fromEntries(AFFILIATE_STATUSES.map((status) => [status, 0])) as Record<AffiliateStatus, number>;
    for (const row of grouped) if (row._id in counts) counts[row._id] = row.count;

    return {
      data: rows.map((row) => ({
        affiliate: row,
        user: users.get(String(row.user)) ?? null,
        signups: referralBy.get(String(row._id))?.signups ?? 0,
        converted: referralBy.get(String(row._id))?.converted ?? 0,
        totals: summarizeCommissions(commissions.filter((c) => String(c.affiliate) === String(row._id)).map(toStateRow), now),
      })),
      counts: { all: Object.values(counts).reduce((sum, value) => sum + value, 0), ...counts },
      pagination: paginationOf(page, limit, totalItems),
    };
  }

  async identities(ids: Types.ObjectId[]): Promise<Map<string, AffiliateIdentity>> {
    if (!ids.length) return new Map();
    const rows = await this.connection.model('User').find({ _id: { $in: ids } }).select('fullname email phone').lean<AffiliateIdentity[]>();
    return new Map(rows.map((row) => [String(row._id), row]));
  }
}
