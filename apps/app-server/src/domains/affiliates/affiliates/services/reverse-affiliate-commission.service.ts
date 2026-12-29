import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { AffiliateReverseReason } from '@academyos/constants';

export type ReverseOutcome = 'reversed' | 'clawback' | 'none';

@Injectable()
export class ReverseAffiliateCommissionService {
  constructor(
    @InjectModel(AffiliateCommission.name) private readonly model: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
  ) {}

  async execute(commissionId: Types.ObjectId | string, reason: AffiliateReverseReason, actorId: string | null = null): Promise<ReverseOutcome> {
    const row = await this.model.findById(commissionId).lean();
    if (!row || row.kind !== 'earned' || row.reversedAt) return 'none';
    const now = new Date();
    const actor = actorId ? new Types.ObjectId(actorId) : null;

    const reversed = await this.model.updateOne(
      { _id: row._id, reversedAt: null, payout: null },
      { $set: { reversedAt: now, reverseReason: reason, reversedBy: actor } },
    );
    if (reversed.modifiedCount) {
      if (reason === 'refund' && row.charge) {
        await this.referralModel.updateOne({ _id: row.referral, rewardedCharge: row.charge }, { $set: { rewardedCharge: null, convertedAt: null } });
      }
      return 'reversed';
    }

    try {
      await this.model.create({
        affiliate: row.affiliate,
        referral: row.referral,
        key: `clawback:${String(row._id)}`,
        kind: 'clawback',
        charge: row.charge,
        subscription: row.subscription,
        amountMinor: -row.amountMinor,
        holdUntil: now,
        blocked: false,
        reverseReason: reason,
        reversedBy: actor,
      });
      return 'clawback';
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return 'none';
      throw error;
    }
  }
}
