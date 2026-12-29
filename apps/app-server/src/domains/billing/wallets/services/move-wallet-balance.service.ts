import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserWallet, UserWalletDocument } from '../schemas/user-wallet.schema';
import { WalletRefKind, WalletTransaction, WalletTransactionDocument } from '../schemas/wallet-transaction.schema';
import { FindOrCreateWalletService } from './find-or-create-wallet.service';
import { BillingErrorCode, WalletDirection, WalletReason } from '@academyos/enums';

export interface WalletMove {
  userId: string;
  amountMinor: number;
  reason: WalletReason;
  idempotencyKey: string;
  ref?: { kind: WalletRefKind; id: string } | null;
  note?: string;
  actorId?: string | null;
}

export interface WalletMoveResult {
  applied: boolean;
  balanceMinor: number;
  transaction: WalletTransactionDocument | null;
}

@Injectable()
export class MoveWalletBalanceService {
  private readonly logger = new Logger(MoveWalletBalanceService.name);

  constructor(
    @InjectModel(UserWallet.name) private readonly walletModel: Model<UserWalletDocument>,
    @InjectModel(WalletTransaction.name) private readonly transactionModel: Model<WalletTransactionDocument>,
    private readonly findOrCreateWalletService: FindOrCreateWalletService,
  ) {}

  credit(move: WalletMove): Promise<WalletMoveResult> {
    return this.execute(WalletDirection.CREDIT, move);
  }

  debit(move: WalletMove): Promise<WalletMoveResult> {
    return this.execute(WalletDirection.DEBIT, move);
  }

  private async execute(direction: WalletDirection, move: WalletMove): Promise<WalletMoveResult> {
    if (!Number.isInteger(move.amountMinor) || move.amountMinor < 1) {
      throw new Error(`مبلغ حركة غير صحيح: ${move.amountMinor}`);
    }

    const wallet = await this.findOrCreateWalletService.execute(move.userId);

    let transaction: WalletTransactionDocument;
    try {
      transaction = await this.transactionModel.create({
        wallet: wallet._id,
        user: wallet.user,
        direction,
        reason: move.reason,
        amountMinor: move.amountMinor,
        ref: move.ref ? { kind: move.ref.kind, id: new Types.ObjectId(move.ref.id) } : null,
        note: move.note ?? '',
        actor: move.actorId ? new Types.ObjectId(move.actorId) : null,
        idempotencyKey: move.idempotencyKey,
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const current = await this.walletModel.findById(wallet._id).lean();
      return { applied: false, balanceMinor: current?.balanceMinor ?? wallet.balanceMinor, transaction: null };
    }

    const isDebit = direction === WalletDirection.DEBIT;
    const updated = await this.walletModel.findOneAndUpdate(
      { _id: wallet._id, ...(isDebit ? { balanceMinor: { $gte: move.amountMinor } } : {}) },
      { $inc: { balanceMinor: isDebit ? -move.amountMinor : move.amountMinor } },
      { new: true },
    );

    if (!updated) {
      await this.transactionModel.deleteOne({ _id: transaction._id });
      const current = await this.walletModel.findById(wallet._id).lean();
      const available = current?.balanceMinor ?? 0;
      throw new ForbiddenException({
        code: BillingErrorCode.INSUFFICIENT_BALANCE,
        message: 'رصيد محفظتك لا يكفي لإتمام العملية.',
        details: {
          requiredMinor: move.amountMinor,
          availableMinor: available,
          shortfallMinor: move.amountMinor - available,
        },
      });
    }

    transaction.balanceAfterMinor = updated.balanceMinor;
    await transaction.save().catch((error: Error) =>
      this.logger.error(`الرصيد اتحرّك وصفّ الحركة ${String(transaction._id)} مااتحدّثش: ${error.message}`),
    );

    return { applied: true, balanceMinor: updated.balanceMinor, transaction };
  }
}
