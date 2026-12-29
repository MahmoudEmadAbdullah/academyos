import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WalletTransaction, WalletTransactionDocument } from 'src/domains/billing/wallets/schemas/wallet-transaction.schema';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { AFFILIATE_COMMISSION_LOOKBACK_MS } from 'src/shared/constants';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliateReferral, AffiliateReferralDocument } from '../schemas/affiliate-referral.schema';
import { Affiliate, AffiliateDocument } from '../schemas/affiliate.schema';
import { commissionBase, commissionFor, type LedgerMove } from '../utils/commission.util';
import { ReverseAffiliateCommissionService } from './reverse-affiliate-commission.service';
import { WalletDirection, WalletReason } from '@academyos/enums';

const DAY_MS = 24 * 60 * 60 * 1000;

type ChargeRow = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  direction: WalletDirection;
  reason: WalletReason;
  amountMinor: number;
  ref?: { kind: string; id: Types.ObjectId } | null;
  createdAt: Date;
};

export interface RecordCommissionsResult {
  awarded: number;
  reversed: number;
}

@Injectable()
export class RecordAffiliateCommissionsService {
  private readonly logger = new Logger(RecordAffiliateCommissionsService.name);

  constructor(
    @InjectModel(WalletTransaction.name) private readonly walletModel: Model<WalletTransactionDocument>,
    @InjectModel(AffiliateReferral.name) private readonly referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private readonly model: Model<AffiliateCommissionDocument>,
    @InjectModel(Affiliate.name) private readonly affiliateModel: Model<AffiliateDocument>,
    private readonly reverseAffiliateCommissionService: ReverseAffiliateCommissionService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(now = new Date()): Promise<RecordCommissionsResult> {
    const since = new Date(now.getTime() - AFFILIATE_COMMISSION_LOOKBACK_MS);
    const reversed = await this.reverseReturned(since);
    const awarded = await this.award(since);
    return { awarded, reversed };
  }

  private async award(since: Date): Promise<number> {
    const charges = await this.walletModel
      .find({ reason: WalletReason.SUBSCRIPTION, direction: WalletDirection.DEBIT, createdAt: { $gte: since }, balanceAfterMinor: { $ne: null } })
      .select('user direction reason amountMinor ref createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean<ChargeRow[]>();
    if (!charges.length) return 0;

    const users = [...new Set(charges.map((charge) => String(charge.user)))].map((id) => new Types.ObjectId(id));
    const referrals = await this.referralModel
      .find({ referred: { $in: users }, rewardedCharge: null, review: { $ne: 'rejected' } })
      .lean();

    let awarded = 0;
    for (const referral of referrals) {
      try {
        const own = charges.filter((charge) => String(charge.user) === String(referral.referred));
        if (await this.awardFirst(referral, own)) awarded++;
      } catch (error) {
        this.logger.error(`عمولة الإسناد ${String(referral._id)} فشلت: ${(error as Error).message}`);
      }
    }
    return awarded;
  }

  private async awardFirst(referral: AffiliateReferral & { _id: Types.ObjectId }, charges: ChargeRow[]): Promise<boolean> {
    const last = charges[charges.length - 1];
    const ledger = await this.walletModel
      .find({ user: referral.referred, balanceAfterMinor: { $ne: null }, createdAt: { $lte: last.createdAt } })
      .select('direction reason amountMinor ref createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean<ChargeRow[]>();
    const moves: LedgerMove[] = ledger.map((row) => ({
      id: String(row._id),
      direction: row.direction,
      reason: row.reason,
      amountMinor: row.amountMinor,
      ref: row.ref ? { kind: row.ref.kind, id: String(row.ref.id) } : null,
    }));

    const subscriptionIds = charges.filter((charge) => charge.ref?.kind === 'subscription').map((charge) => charge.ref!.id);
    const returned = new Set(
      (
        await this.walletModel
          .find({ user: referral.referred, reason: WalletReason.REVERSAL, 'ref.kind': 'subscription', 'ref.id': { $in: subscriptionIds } })
          .select('ref')
          .lean<ChargeRow[]>()
      ).map((row) => String(row.ref?.id)),
    );

    for (const charge of charges) {
      if (charge.ref && returned.has(String(charge.ref.id))) continue;
      const base = commissionBase(moves, String(charge._id));
      if (base <= 0) continue;
      return this.create(referral, charge, base);
    }
    return false;
  }

  private async create(referral: AffiliateReferral & { _id: Types.ObjectId }, charge: ChargeRow, base: number): Promise<boolean> {
    const affiliate = await this.affiliateModel.findById(referral.affiliate).lean();
    if (!affiliate || affiliate.status === 'closed') return false;

    const claimed = await this.referralModel.updateOne(
      { _id: referral._id, rewardedCharge: null },
      { $set: { rewardedCharge: charge._id, convertedAt: charge.createdAt } },
    );
    if (!claimed.modifiedCount) return false;

    const amountMinor = commissionFor(base, referral.terms.rateBps);
    if (amountMinor <= 0) return false;

    let row: AffiliateCommissionDocument;
    try {
      row = await this.model.create({
        affiliate: affiliate._id,
        referral: referral._id,
        key: `charge:${String(charge._id)}`,
        kind: 'earned',
        charge: charge._id,
        subscription: charge.ref?.kind === 'subscription' ? charge.ref.id : null,
        chargeMinor: charge.amountMinor,
        baseMinor: base,
        rateBps: referral.terms.rateBps,
        amountMinor,
        holdUntil: new Date(charge.createdAt.getTime() + referral.terms.holdDays * DAY_MS),
        blocked: referral.review === 'flagged' || affiliate.status !== 'active',
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return false;
      await this.referralModel.updateOne({ _id: referral._id, rewardedCharge: charge._id }, { $set: { rewardedCharge: null, convertedAt: null } });
      throw error;
    }

    this.notifyService.affiliateCommission(row._id, amountMinor, referral.terms.holdDays, affiliate.user);
    return true;
  }

  private async reverseReturned(since: Date): Promise<number> {
    const returns = await this.walletModel
      .find({ reason: WalletReason.REVERSAL, direction: WalletDirection.CREDIT, 'ref.kind': 'subscription', createdAt: { $gte: since } })
      .select('ref')
      .lean<ChargeRow[]>();
    if (!returns.length) return 0;

    const rows = await this.model
      .find({ subscription: { $in: returns.map((row) => row.ref!.id) }, kind: 'earned', reversedAt: null })
      .select('_id')
      .lean();
    let count = 0;
    for (const row of rows) {
      const outcome = await this.reverseAffiliateCommissionService.execute(row._id, 'refund');
      if (outcome !== 'none') count++;
    }
    return count;
  }
}
