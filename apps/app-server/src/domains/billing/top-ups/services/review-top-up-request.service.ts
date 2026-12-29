import { BadRequestException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TOPUP_MAX_MINOR } from 'src/shared/constants';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { SubscribeResult, SubscribeService } from '../../subscriptions/services/subscribe.service';
import { MoveWalletBalanceService } from '../../wallets/services/move-wallet-balance.service';
import { RecordTransferPaymentService } from '../../payments/services/record-transfer-payment.service';
import { TopUpRequest, TopUpRequestDocument } from '../schemas/top-up-request.schema';
import { TopUpPurpose, TopUpStatus, WalletReason } from '@academyos/enums';

export interface ReviewTopUpInput {
  requestId: string;
  adminId: string;
  approve: boolean;
  approvedMinor?: number | null;
  rejectReason?: string | null;
}

export interface ReviewTopUpResult {
  request: TopUpRequestDocument;
  balanceMinor: number | null;
  subscribed: SubscribeResult | null;
  subscribeError: string | null;
}

@Injectable()
export class ReviewTopUpRequestService {
  private readonly logger = new Logger(ReviewTopUpRequestService.name);

  constructor(
    @InjectModel(TopUpRequest.name) private readonly model: Model<TopUpRequestDocument>,
    private readonly moveWalletBalanceService: MoveWalletBalanceService,
    private readonly subscribeService: SubscribeService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
    private readonly recordTransferPaymentService: RecordTransferPaymentService,
  ) {}

  async execute(input: ReviewTopUpInput): Promise<ReviewTopUpResult> {
    if (!Types.ObjectId.isValid(input.requestId)) throw new NotFoundException('الطلب غير موجود');
    const filter = { _id: new Types.ObjectId(input.requestId), status: TopUpStatus.AWAITING_REVIEW };
    const reviewed = { reviewedBy: new Types.ObjectId(input.adminId), reviewedAt: new Date() };

    if (!input.approve) {
      const reason = input.rejectReason?.trim();
      if (!reason) throw new BadRequestException('سبب الرفض مطلوب — صاحب الطلب سيقرؤه');
      const request = await this.model.findOneAndUpdate(
        filter,
        { $set: { status: TopUpStatus.REJECTED, rejectReason: reason.slice(0, 500), ...reviewed } },
        { new: true },
      );
      if (!request) throw new NotFoundException('الطلب غير موجود أو تمّت مراجعته');
      if (request.intent?.promo) await this.redeemPromoCodeService.release(String(request.intent.promo.subscription));
      return { request, balanceMinor: null, subscribed: null, subscribeError: null };
    }

    const pending = await this.model.findOne(filter);
    if (!pending) throw new NotFoundException('الطلب غير موجود أو تمّت مراجعته');

    const approvedMinor = input.approvedMinor ?? pending.amountMinor;
    if (!Number.isInteger(approvedMinor) || approvedMinor < 1 || approvedMinor > TOPUP_MAX_MINOR) {
      throw new BadRequestException('المبلغ المعتمَد غير صحيح');
    }

    const request = await this.model.findOneAndUpdate(
      filter,
      { $set: { status: TopUpStatus.APPROVED, approvedMinor, ...reviewed } },
      { new: true },
    );
    if (!request) throw new NotFoundException('الطلب غير موجود أو تمّت مراجعته');

    const moved = await this.moveWalletBalanceService.credit({
      userId: String(request.user),
      amountMinor: approvedMinor,
      reason: WalletReason.TOP_UP,
      idempotencyKey: `topup:${String(request._id)}`,
      ref: { kind: 'top_up', id: String(request._id) },
      note: request.method.label.ar,
      actorId: input.adminId,
    });

    let subscribed: SubscribeResult | null = null;
    let subscribeError: string | null = null;
    if (request.purpose === TopUpPurpose.SUBSCRIPTION && request.intent) {
      try {
        subscribed = await this.subscribeService.execute({
          platformId: String(request.intent.platform),
          payerId: String(request.user),
          planKey: request.intent.plan,
          period: request.intent.period,
          reservedSubscriptionId: request.intent.promo ? String(request.intent.promo.subscription) : null,
          pricedAt: request.createdAt ?? null,
        });
      } catch (error) {
        if (request.intent.promo) await this.redeemPromoCodeService.release(String(request.intent.promo.subscription));
        subscribeError = error instanceof HttpException ? error.message : 'تعذّر تفعيل الاشتراك';
        this.logger.warn(`الشحن ${String(request._id)} اتوافق عليه والاشتراك ماتفعّلش: ${(error as Error).message}`);
      }
    }

    await this.recordTransferPaymentService.execute({
      request,
      approvedMinor,
      adminId: input.adminId,
      walletTransactionId: moved.transaction ? String(moved.transaction._id) : null,
      subscriptionId: subscribed?.subscription ? String(subscribed.subscription._id) : null,
      subscribeError,
    });

    return { request, balanceMinor: subscribed?.balanceMinor ?? moved.balanceMinor, subscribed, subscribeError };
  }
}
