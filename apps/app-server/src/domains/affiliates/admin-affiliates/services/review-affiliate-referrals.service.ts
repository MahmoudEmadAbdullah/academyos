import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AffiliateCode, AffiliateCodeDocument } from '../../affiliates/schemas/affiliate-code.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from '../../affiliates/schemas/affiliate-commission.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../../affiliates/schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../../affiliates/schemas/affiliate.schema';
import { pageOf, paginationOf, type PageInput } from '../../affiliates/services/find-affiliate-records.service';
import { ReverseAffiliateCommissionService } from '../../affiliates/services/reverse-affiliate-commission.service';
import { FindAffiliatesPageService } from './find-affiliates-page.service';

export type AffiliateReferralDecision = 'clear' | 'rejected';

@Injectable()
export class ReviewAffiliateReferralsService {
  constructor(
    @InjectModel(AffiliateReferral.name) private readonly model: Model<AffiliateReferralDocument>,
    @InjectModel(Affiliate.name) private readonly affiliateModel: Model<AffiliateDocument>,
    @InjectModel(AffiliateCode.name) private readonly codeModel: Model<AffiliateCodeDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    private readonly reverseAffiliateCommissionService: ReverseAffiliateCommissionService,
    private readonly findAffiliatesPageService: FindAffiliatesPageService,
  ) {}

  async queue(input: PageInput) {
    const { page, limit, skip } = pageOf(input);
    const filter = { review: 'flagged' as const };
    const [rows, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: 1, _id: 1 }).skip(skip).limit(limit).lean(),
      this.model.countDocuments(filter),
    ]);
    const affiliates = await this.affiliateModel.find({ _id: { $in: rows.map((row) => row.affiliate) } }).select('user').lean();
    const affiliateUser = new Map(affiliates.map((row) => [String(row._id), row.user]));
    const [users, codes, commissions] = await Promise.all([
      this.findAffiliatesPageService.identities([...rows.map((row) => row.referred), ...affiliates.map((row) => row.user)]),
      this.codeModel.find({ _id: { $in: rows.map((row) => row.code) } }).select('code').lean(),
      this.commissionModel.find({ referral: { $in: rows.map((row) => row._id) }, reversedAt: null }).select('referral amountMinor').lean(),
    ]);
    const codeBy = new Map(codes.map((row) => [String(row._id), row.code]));
    const heldBy = new Map<string, number>();
    for (const row of commissions) heldBy.set(String(row.referral), (heldBy.get(String(row.referral)) ?? 0) + row.amountMinor);

    return {
      data: rows.map((row) => ({
        referral: row,
        referred: users.get(String(row.referred)) ?? null,
        affiliateUser: users.get(String(affiliateUser.get(String(row.affiliate)))) ?? null,
        code: codeBy.get(String(row.code)) ?? '',
        heldMinor: heldBy.get(String(row._id)) ?? 0,
      })),
      pagination: paginationOf(page, limit, total),
    };
  }

  async decide(referralId: string, decision: AffiliateReferralDecision, adminId: string): Promise<AffiliateReferralDocument> {
    if (!Types.ObjectId.isValid(referralId)) throw new NotFoundException('الإحالة غير موجودة');
    const from = decision === 'clear' ? ['flagged'] : ['flagged', 'clear'];
    const row = await this.model.findOneAndUpdate(
      { _id: new Types.ObjectId(referralId), review: { $in: from } },
      { $set: { review: decision, reviewedBy: new Types.ObjectId(adminId), reviewedAt: new Date() } },
      { new: true },
    );
    if (!row) throw new ConflictException('تمت مراجعة هذه الإحالة بالفعل');

    if (decision === 'clear') {
      const affiliate = await this.affiliateModel.findById(row.affiliate).select('status').lean();
      if (affiliate?.status === 'active') {
        await this.commissionModel.updateMany({ referral: row._id, blocked: true, reversedAt: null }, { $set: { blocked: false } });
      }
      return row;
    }

    const open = await this.commissionModel.find({ referral: row._id, kind: 'earned', reversedAt: null }).select('_id').lean();
    for (const commission of open) await this.reverseAffiliateCommissionService.execute(commission._id, 'fraud', adminId);
    return row;
  }
}
