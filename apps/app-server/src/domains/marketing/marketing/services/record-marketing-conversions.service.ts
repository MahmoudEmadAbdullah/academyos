import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Subscription, SubscriptionDocument } from 'src/domains/billing/subscriptions/schemas/subscription.schema';
import { WalletTransaction, WalletTransactionDocument } from 'src/domains/billing/wallets/schemas/wallet-transaction.schema';
import { MARKETING_CONVERSION_LOOKBACK_MS } from 'src/shared/constants';
import { cashFundedPart, type LedgerMove } from 'src/shared/utils/wallet-cash.util';
import { MarketingConversion, MarketingConversionDocument } from '../schemas/marketing-conversion.schema';
import { WalletDirection, WalletReason } from '@academyos/enums';

type LedgerRow = {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  direction: WalletDirection;
  reason: WalletReason;
  amountMinor: number;
  ref?: { kind: string; id: Types.ObjectId } | null;
  createdAt: Date;
};

const REVENUE_REASONS = [WalletReason.SUBSCRIPTION, WalletReason.QUOTA_PACK];

export interface RecordConversionsResult {
  recorded: number;
  reversed: number;
}

@Injectable()
export class RecordMarketingConversionsService {
  private readonly logger = new Logger(RecordMarketingConversionsService.name);

  constructor(
    @InjectModel(WalletTransaction.name) private readonly walletModel: Model<WalletTransactionDocument>,
    @InjectModel(Subscription.name) private readonly subscriptionModel: Model<SubscriptionDocument>,
    @InjectModel(MarketingConversion.name) private readonly model: Model<MarketingConversionDocument>,
  ) {}

  async execute(now = new Date()): Promise<RecordConversionsResult> {
    const since = new Date(now.getTime() - MARKETING_CONVERSION_LOOKBACK_MS);
    const reversed = await this.reverse(since);
    const recorded = await this.record(since);
    return { recorded, reversed };
  }

  private async record(since: Date): Promise<number> {
    const charges = await this.walletModel
      .find({ reason: { $in: REVENUE_REASONS }, direction: WalletDirection.DEBIT, createdAt: { $gte: since }, balanceAfterMinor: { $ne: null } })
      .select('user direction reason amountMinor ref createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean<LedgerRow[]>();
    if (!charges.length) return 0;

    const done = new Set(
      (await this.model.find({ key: { $in: charges.map((charge) => `charge:${String(charge._id)}`) } }).select('key').lean()).map((row) => row.key),
    );
    const pending = charges.filter((charge) => !done.has(`charge:${String(charge._id)}`));
    if (!pending.length) return 0;

    const subscriptionIds = pending.filter((charge) => charge.ref?.kind === 'subscription').map((charge) => charge.ref!.id);
    const [subscriptions, returned] = await Promise.all([
      this.subscriptionModel.find({ _id: { $in: subscriptionIds } }).select('platform').lean(),
      this.walletModel
        .find({ reason: WalletReason.REVERSAL, 'ref.kind': 'subscription', 'ref.id': { $in: subscriptionIds } })
        .select('ref')
        .lean<LedgerRow[]>(),
    ]);
    const platformOf = new Map(subscriptions.map((row) => [String(row._id), row.platform]));
    const returnedIds = new Set(returned.map((row) => String(row.ref?.id)));

    let recorded = 0;
    for (const charge of pending) {
      try {
        if (charge.ref && returnedIds.has(String(charge.ref.id))) continue;
        const cash = await this.cashOf(charge);
        if (cash <= 0) continue;
        const subscription = charge.ref?.kind === 'subscription' ? charge.ref.id : null;
        const platform = subscription ? (platformOf.get(String(subscription)) ?? null) : null;
        if (await this.write(charge, cash, subscription, platform)) recorded++;
      } catch (error) {
        this.logger.error(`تحويل الخصم ${String(charge._id)} ماتسجّلش: ${(error as Error).message}`);
      }
    }
    return recorded;
  }

  private async cashOf(charge: LedgerRow): Promise<number> {
    const ledger = await this.walletModel
      .find({ user: charge.user, balanceAfterMinor: { $ne: null }, createdAt: { $lte: charge.createdAt } })
      .select('direction reason amountMinor ref createdAt')
      .sort({ createdAt: 1, _id: 1 })
      .lean<LedgerRow[]>();
    const moves: LedgerMove[] = ledger.map((row) => ({
      id: String(row._id),
      direction: row.direction,
      reason: row.reason,
      amountMinor: row.amountMinor,
      ref: row.ref ? { kind: row.ref.kind, id: String(row.ref.id) } : null,
    }));
    return cashFundedPart(moves, String(charge._id));
  }

  private async write(charge: LedgerRow, cash: number, subscription: Types.ObjectId | null, platform: Types.ObjectId | null): Promise<boolean> {
    const row = {
      key: `charge:${String(charge._id)}`,
      user: charge.user,
      platform,
      subscription,
      charge: charge._id,
      cashMinor: cash,
      chargeMinor: charge.amountMinor,
      at: charge.createdAt,
    };
    const firstCandidate = charge.reason === WalletReason.SUBSCRIPTION && platform && !(await this.model.exists({ platform, kind: 'first' }));
    try {
      await this.model.create({ ...row, kind: firstCandidate ? 'first' : 'later' });
      return true;
    } catch (error) {
      if ((error as { code?: number; keyPattern?: Record<string, number> }).code !== 11000) throw error;
      if (!firstCandidate || (error as { keyPattern?: Record<string, number> }).keyPattern?.key) return false;
      try {
        await this.model.create({ ...row, kind: 'later' });
        return true;
      } catch (retry) {
        if ((retry as { code?: number }).code === 11000) return false;
        throw retry;
      }
    }
  }

  private async reverse(since: Date): Promise<number> {
    const returns = await this.walletModel
      .find({ reason: WalletReason.REVERSAL, direction: WalletDirection.CREDIT, 'ref.kind': 'subscription', createdAt: { $gte: since } })
      .select('ref createdAt')
      .lean<LedgerRow[]>();
    if (!returns.length) return 0;
    let count = 0;
    for (const row of returns) {
      const result = await this.model.updateMany(
        { subscription: row.ref!.id, reversedAt: null },
        { $set: { reversedAt: row.createdAt, kind: 'later' } },
      );
      count += result.modifiedCount;
    }
    return count;
  }
}
