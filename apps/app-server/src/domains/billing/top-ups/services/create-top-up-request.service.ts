import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TOPUP_MAX_MINOR, TOPUP_MAX_PENDING, TOPUP_PER_DAY, topUpProofDirectory } from 'src/shared/constants';
import { RedeemPromoCodeService } from '../../promo-codes/services/redeem-promo-code.service';
import { SubscribeService } from '../../subscriptions/services/subscribe.service';
import { TopUpRequest, TopUpRequestDocument } from '../schemas/top-up-request.schema';
import { TOPUP_MIN_MINOR } from '@academyos/constants';
import {
  CdnVisibility,
  SubscriptionPeriod,
  TopUpPurpose,
  TopUpStatus,
  TransferMethodKind,
} from '@academyos/enums';

export interface CreateTopUpRequestInput {
  userId: string;
  amountMinor: number;
  method: { id: string; kind: TransferMethodKind; label: { ar: string; en: string }; number: string };
  senderNumber: string;
  reference?: string | null;
  proofKey: string;
  intent?: { platformId: string; plan: string; period: SubscriptionPeriod; code?: string | null } | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const normalizeReference = (value: string | null | undefined): string | null => {
  const clean = (value ?? '').replace(/[\s-]/g, '').toUpperCase();
  return clean || null;
};

export const topUpProofPrefix = (userId: string): string => `${CdnVisibility.PRIVATE}/${topUpProofDirectory(userId)}/`;

@Injectable()
export class CreateTopUpRequestService {
  constructor(
    @InjectModel(TopUpRequest.name) private readonly model: Model<TopUpRequestDocument>,
    private readonly subscribeService: SubscribeService,
    private readonly redeemPromoCodeService: RedeemPromoCodeService,
  ) {}

  async execute(input: CreateTopUpRequestInput): Promise<TopUpRequestDocument> {
    const user = new Types.ObjectId(input.userId);

    if (!Number.isInteger(input.amountMinor) || input.amountMinor < TOPUP_MIN_MINOR) {
      throw new BadRequestException(`أقل مبلغ للشحن ${TOPUP_MIN_MINOR / 100} جنيه`);
    }
    if (input.amountMinor > TOPUP_MAX_MINOR) {
      throw new BadRequestException(`أقصى مبلغ للشحن في الطلب الواحد ${TOPUP_MAX_MINOR / 100} جنيه`);
    }

    const sender = input.senderNumber.trim();
    if (sender.length < 4 || sender.length > 60) throw new BadRequestException('يُرجى إدخال الرقم الذي حوّلت منه');

    if (!input.proofKey.startsWith(topUpProofPrefix(input.userId)) || input.proofKey.includes('..')) {
      throw new BadRequestException('صورة الإيصال غير صالحة — يُرجى رفعها من جديد');
    }

    const [pending, today] = await Promise.all([
      this.model.countDocuments({ user, status: TopUpStatus.AWAITING_REVIEW }),
      this.model.countDocuments({ user, createdAt: { $gte: new Date(Date.now() - DAY_MS) } }),
    ]);
    if (pending >= TOPUP_MAX_PENDING) {
      throw new BadRequestException('لديك طلبات شحن قيد المراجعة — يُرجى انتظار مراجعتها قبل إرسال طلب جديد');
    }
    if (today >= TOPUP_PER_DAY) throw new BadRequestException('بلغت الحدّ اليومي لطلبات الشحن — حاول غدًا');

    const promo = input.intent?.code?.trim() ? await this.reservePromo(input) : null;

    try {
      return await this.model.create({
        user,
        amountMinor: input.amountMinor,
        method: {
          id: new Types.ObjectId(input.method.id),
          kind: input.method.kind,
          label: input.method.label,
          number: input.method.number,
        },
        senderNumber: sender,
        reference: normalizeReference(input.reference),
        proof: input.proofKey,
        purpose: input.intent ? TopUpPurpose.SUBSCRIPTION : TopUpPurpose.WALLET,
        intent: input.intent
          ? {
              platform: new Types.ObjectId(input.intent.platformId),
              plan: input.intent.plan,
              period: input.intent.period,
              promo,
            }
          : null,
      });
    } catch (error) {
      if (promo) await this.redeemPromoCodeService.release(String(promo.subscription));
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException('تعذّر قبول هذا الإيصال — رقم العملية مستخدَم في طلب آخر');
      }
      throw error;
    }
  }

  private async reservePromo(input: CreateTopUpRequestInput): Promise<{ code: string; subscription: Types.ObjectId; discountMinor: number } | null> {
    const intent = input.intent!;
    const { promo, quote } = await this.subscribeService.quote(intent.platformId, intent.plan, intent.period, intent.code);
    if (!promo) return null;

    const subscription = new Types.ObjectId();
    await this.redeemPromoCodeService.reserve({
      promoId: String(promo._id),
      code: promo.code,
      platformId: intent.platformId,
      payerId: input.userId,
      subscriptionId: String(subscription),
      discountMinor: quote.discountMinor,
    });
    return { code: promo.code, subscription, discountMinor: quote.discountMinor };
  }
}
