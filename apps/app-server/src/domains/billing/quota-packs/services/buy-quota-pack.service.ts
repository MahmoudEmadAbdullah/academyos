import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ENTITLEMENTS, EntitlementKey, planLabel } from 'src/shared/constants';
import { ResolvedBilling } from '../../entitlements/utils/resolve-entitlements.util';
import { MoveWalletBalanceService } from '../../wallets/services/move-wallet-balance.service';
import { QuotaBalance, QuotaBalanceDocument } from '../schemas/quota-balance.schema';
import { QuotaPackPurchase, QuotaPackPurchaseDocument } from '../schemas/quota-pack-purchase.schema';
import { ManageQuotaPacksService } from './manage-quota-packs.service';
import { BillingErrorCode, WalletReason } from '@academyos/enums';

export interface BuyQuotaPackInput {
  platformId: string;
  payerId: string;
  packKey: string;
  billing: ResolvedBilling;
}

export interface BuyQuotaPackResult {
  entitlement: EntitlementKey;
  added: number;
  remaining: number;
  balanceMinor: number;
}

@Injectable()
export class BuyQuotaPackService {
  private readonly logger = new Logger(BuyQuotaPackService.name);

  constructor(
    @InjectModel(QuotaBalance.name) private readonly balanceModel: Model<QuotaBalanceDocument>,
    @InjectModel(QuotaPackPurchase.name) private readonly purchaseModel: Model<QuotaPackPurchaseDocument>,
    private readonly manageQuotaPacksService: ManageQuotaPacksService,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
  ) {}

  async execute(input: BuyQuotaPackInput): Promise<BuyQuotaPackResult> {
    const pack = await this.manageQuotaPacksService.findActiveByKey(input.packKey);
    const entitlement = pack.entitlement;

    if (input.billing.values[entitlement] === 0) {
      throw new ForbiddenException({
        code: BillingErrorCode.FEATURE_NOT_AVAILABLE,
        message: `«${ENTITLEMENTS[entitlement].label.ar}» غير متاحة في باقتك الحالية.`,
        details: { entitlement, plan: input.billing.planKey },
      });
    }

    const purchaseId = new Types.ObjectId();
    const platform = new Types.ObjectId(input.platformId);
    const moved = await this.moveWalletBalanceService.debit({
      userId: input.payerId,
      amountMinor: pack.priceMinor,
      reason: WalletReason.QUOTA_PACK,
      idempotencyKey: `quota_pack:${String(purchaseId)}`,
      ref: { kind: 'quota_pack', id: String(purchaseId) },
      note: planLabel(pack.name),
    });

    try {
      await this.purchaseModel.create({
        _id: purchaseId,
        platform,
        payer: new Types.ObjectId(input.payerId),
        pack: { key: pack.key, entitlement, name: pack.name, amount: pack.amount, priceMinor: pack.priceMinor },
      });
      const balance = await this.balanceModel.findOneAndUpdate(
        { platform, key: entitlement },
        { $inc: { remaining: pack.amount } },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      );
      return { entitlement, added: pack.amount, remaining: balance.remaining, balanceMinor: moved.balanceMinor };
    } catch (error) {
      this.logger.error(`شراء الحزمة ${String(purchaseId)} فشل بعد الخصم — بنرجّع المبلغ: ${(error as Error).message}`);
      await this.moveWalletBalanceService.credit({
        userId: input.payerId,
        amountMinor: pack.priceMinor,
        reason: WalletReason.REVERSAL,
        idempotencyKey: `quota_pack:${String(purchaseId)}:reversal`,
        ref: { kind: 'quota_pack', id: String(purchaseId) },
        note: planLabel(pack.name),
      });
      throw error;
    }
  }
}
