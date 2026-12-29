import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { MoveWalletBalanceService } from 'src/domains/billing/wallets/services/move-wallet-balance.service';
import { PhoneHelperService } from 'src/shared/helpers/services/phone-helper.service';
import { AFFILIATE_HOLDER_NAME_MAX, AFFILIATE_HOLDER_NAME_MIN, AFFILIATE_PAYOUT_COUNTRY, AFFILIATE_PAYOUTS_PER_DAY } from 'src/shared/constants';
import { AffiliateCommission, AffiliateCommissionDocument } from '../schemas/affiliate-commission.schema';
import { AffiliatePayout, AffiliatePayoutDocument } from '../schemas/affiliate-payout.schema';
import { AffiliateAccessService } from './affiliate-access.service';
import { FindAffiliateProgramService } from './find-affiliate-program.service';
import { AffiliatePayoutKind, AffiliatePayoutMethod } from '@academyos/constants';
import { AffiliateErrorCode, WalletReason } from '@academyos/enums';

export interface RequestAffiliatePayoutInput {
  kind: AffiliatePayoutKind;
  target?: { method: AffiliatePayoutMethod; holderName: string; phone: string } | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RequestAffiliatePayoutService {
  private readonly logger = new Logger(RequestAffiliatePayoutService.name);

  constructor(
    @InjectModel(AffiliatePayout.name) private readonly model: Model<AffiliatePayoutDocument>,
    @InjectModel(AffiliateCommission.name) private readonly commissionModel: Model<AffiliateCommissionDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly affiliateAccessService: AffiliateAccessService,
    private readonly findAffiliateProgramService: FindAffiliateProgramService,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly phoneHelperService: PhoneHelperService,
  ) {}

  async execute(userId: string, input: RequestAffiliatePayoutInput): Promise<AffiliatePayoutDocument> {
    const affiliate = await this.affiliateAccessService.requireWritable(userId);
    const program = await this.findAffiliateProgramService.execute();
    const target = input.kind === 'cash' ? await this.cashTarget(userId, input.target) : null;

    const recent = await this.model.countDocuments({ affiliate: affiliate._id, createdAt: { $gte: new Date(Date.now() - DAY_MS) } });
    if (recent >= AFFILIATE_PAYOUTS_PER_DAY) {
      throw new HttpException('تم إرسال طلبات سحب كثيرة اليوم. يُرجى المحاولة غدًا.', HttpStatus.TOO_MANY_REQUESTS);
    }

    let payout: AffiliatePayoutDocument;
    try {
      payout = await this.model.create({ affiliate: affiliate._id, user: affiliate.user, kind: input.kind, status: 'requested', target });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: AffiliateErrorCode.PAYOUT_OPEN, message: 'لديك طلب سحب قيد المراجعة بالفعل' });
      }
      throw error;
    }

    const now = new Date();
    await this.commissionModel.updateMany(
      { affiliate: affiliate._id, payout: null, reversedAt: null, blocked: false, holdUntil: { $lte: now } },
      { $set: { payout: payout._id } },
    );
    const [sum] = await this.commissionModel.aggregate<{ total: number }>([
      { $match: { payout: payout._id } },
      { $group: { _id: null, total: { $sum: '$amountMinor' } } },
    ]);
    const total = sum?.total ?? 0;
    const minimum = input.kind === 'cash' ? (affiliate.minPayoutMinor ?? program.minPayoutMinor) : 1;

    if (total < minimum) {
      await this.cancel(payout);
      throw new BadRequestException({
        code: AffiliateErrorCode.BELOW_MINIMUM,
        message: input.kind === 'cash' ? 'أرباحك المتاحة أقل من الحدّ الأدنى للسحب النقدي' : 'لا توجد أرباح متاحة للتحويل',
        details: { availableMinor: Math.max(0, total), minPayoutMinor: minimum },
      });
    }

    payout.amountMinor = total;
    await payout.save();

    if (input.kind === 'cash') {
      affiliate.payoutTarget = target;
      await affiliate.save();
      return payout;
    }
    return this.creditWallet(payout);
  }

  async cancelByUser(userId: string, payoutId: string): Promise<void> {
    const affiliate = await this.affiliateAccessService.find(userId);
    const notFound = () => new NotFoundException('طلب السحب غير موجود');
    if (!affiliate || !Types.ObjectId.isValid(payoutId)) throw notFound();
    const payout = await this.model.findOne({ _id: new Types.ObjectId(payoutId), affiliate: affiliate._id });
    if (!payout) throw notFound();
    if (payout.status !== 'requested') throw new ConflictException('لا يمكن إلغاء طلب تمت معالجته');
    if (!(await this.cancel(payout))) throw new ConflictException('لا يمكن إلغاء طلب تمت معالجته');
  }

  private async cancel(payout: AffiliatePayoutDocument): Promise<boolean> {
    const changed = await this.model.updateOne({ _id: payout._id, status: 'requested' }, { $set: { status: 'cancelled' } });
    if (!changed.modifiedCount) return false;
    await this.commissionModel.updateMany({ payout: payout._id, paidOutAt: null }, { $set: { payout: null } });
    return true;
  }

  private async creditWallet(payout: AffiliatePayoutDocument): Promise<AffiliatePayoutDocument> {
    let moved;
    try {
      moved = await this.moveWalletBalanceService.credit({
        userId: String(payout.user),
        amountMinor: payout.amountMinor,
        reason: WalletReason.AFFILIATE,
        idempotencyKey: `affiliate-payout:${String(payout._id)}`,
        ref: { kind: 'affiliate_payout', id: String(payout._id) },
      });
    } catch (error) {
      this.logger.error(`تحويل الأرباح للمحفظة فشل للطلب ${String(payout._id)}: ${(error as Error).message}`);
      await this.cancel(payout);
      throw error;
    }

    const now = new Date();
    await this.model.updateOne(
      { _id: payout._id, status: 'requested' },
      { $set: { status: 'paid', paidAt: now, walletTransaction: moved.transaction?._id ?? null } },
    );
    await this.commissionModel.updateMany({ payout: payout._id }, { $set: { paidOutAt: now } });
    return (await this.model.findById(payout._id))!;
  }

  private async cashTarget(userId: string, raw: RequestAffiliatePayoutInput['target']) {
    const user = await this.connection.model<{ phoneVerified?: boolean }>('User').findById(userId).select('phoneVerified').lean<{ phoneVerified?: boolean }>();
    if (!user?.phoneVerified) {
      throw new ForbiddenException({ code: AffiliateErrorCode.PHONE_REQUIRED, message: 'يُرجى توثيق رقم هاتفك قبل طلب السحب النقدي' });
    }
    if (!raw) throw new BadRequestException('يُرجى اختيار وسيلة السحب');
    const holderName = raw.holderName?.trim().replace(/\s+/g, ' ') ?? '';
    if (holderName.length < AFFILIATE_HOLDER_NAME_MIN || holderName.length > AFFILIATE_HOLDER_NAME_MAX) {
      throw new BadRequestException('يُرجى كتابة اسم صاحب الحساب كما هو مسجّل');
    }
    const phone = this.phoneHelperService.normalize(raw.phone, AFFILIATE_PAYOUT_COUNTRY).e164;
    return { method: raw.method, holderName, phone };
  }
}
