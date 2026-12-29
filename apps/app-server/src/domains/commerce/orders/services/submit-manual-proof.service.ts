import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { MANUAL_PROOFS_PER_DAY } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { FindPaymentInstallationService } from '../../payment-installations/services';
import { TRANSFER_CODE_FIELD } from '../../payment-providers/manual/manual.providers';
import { OrderDocument as ProofOrder } from '../schemas/order.schema';
import { ManualProof, ManualProofDocument } from '../schemas/manual-proof.schema';
import { Order, OrderDocument } from '../schemas/order.schema';
import { normalizeReference } from '../utils/order-status.util';
import { assertAcceptsProof, paymentProofPrefix } from '../utils/payment-proof.util';
import { FindPlatformOrderService } from './find-platform-order.service';
import { OrderEvents } from 'src/domains/events/events/emitters';
import { PAYMENT_PROOF_MAX_BYTES } from '@academyos/constants';
import { OrderStatus, ProofStatus } from '@academyos/enums';

export interface SubmitProofInput {
  platformId: string;
  platformAccountId: string;
  code: string;
  senderNumber: string;
  reference?: string | null;
  amountMinor?: number | null;
  note?: string | null;
  receiptKey: string;
}

@Injectable()
export class SubmitManualProofService {
  constructor(
    @InjectModel(ManualProof.name) private readonly proofModel: Model<ManualProofDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    private readonly findPlatformOrderService: FindPlatformOrderService,
    private readonly awsS3Service: AwsS3Service,
    private readonly findPaymentInstallationService: FindPaymentInstallationService,
    private readonly orderEvents: OrderEvents,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(input: SubmitProofInput): Promise<OrderDocument> {
    const order = await this.findPlatformOrderService.byCode(input.platformId, input.code, input.platformAccountId);

    assertAcceptsProof(order);

    const senderNumber = input.senderNumber.trim();
    if (!senderNumber) throw new BadRequestException('يُرجى كتابة الرقم الذي حوّلت منه');
    const amountMinor = input.amountMinor ?? null;
    if (amountMinor !== null && (!Number.isInteger(amountMinor) || amountMinor < 1)) {
      throw new BadRequestException('المبلغ غير صالح');
    }

    const note = input.note?.trim() || null;
    await this.assertTransferCode(input.platformId, order, note);

    const platform = new Types.ObjectId(input.platformId);
    const platformAccount = new Types.ObjectId(input.platformAccountId);

    const today = await this.proofModel.countDocuments({
      platformAccount,
      createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    if (today >= MANUAL_PROOFS_PER_DAY) throw new BadRequestException('بلغت الحدّ اليومي — حاول غدًا أو تواصل مع المدرّس');

    const reference = normalizeReference(input.reference);
    if (reference) {
      const reused = await this.proofModel.exists({
        platform,
        reference,
        order: { $ne: order._id },
        status: { $in: [ProofStatus.PENDING, ProofStatus.APPROVED] },
      });
      if (reused) throw new ConflictException('سبق تقديم رقم العملية هذا على طلب آخر');
    }

    const receipt = await this.verifyReceipt(input.platformId, String(order._id), input.receiptKey);

    const proof = await this.proofModel.create({
      platform,
      order: order._id,
      platformAccount,
      senderNumber,
      reference,
      amountMinor,
      receipt,
      note,
    });

    void this.sweepUnusedReceipts(platform, input.platformId, order._id as Types.ObjectId);

    order.status = OrderStatus.AWAITING_REVIEW;
    order.rejectionReason = null;
    order.events.push({ at: new Date(), kind: 'proof', note: reference, by: null });
    const saved = await order.save();
    this.orderEvents.proofSubmitted(saved);
    this.notifyService.orderNeedsReview(saved, proof._id);
    return saved;
  }

  private async sweepUnusedReceipts(platform: Types.ObjectId, platformId: string, orderId: Types.ObjectId): Promise<void> {
    try {
      const [keys, proofs] = await Promise.all([
        this.awsS3Service.listKeys(paymentProofPrefix(platformId, String(orderId))),
        this.proofModel.find({ platform, order: orderId }).select('receipt').lean(),
      ]);
      const kept = new Set(proofs.map((proof) => proof.receipt).filter(Boolean));
      await Promise.all(keys.filter((key) => !kept.has(key)).map((key) => this.awsS3Service.deleteFile({ key })));
    } catch {
    }
  }

  private async assertTransferCode(platformId: string, order: ProofOrder, note: string | null): Promise<void> {
    const installation = await this.findPaymentInstallationService
      .execute(platformId, String(order.installation))
      .catch(() => null);
    const code = String(installation?.settings.get(TRANSFER_CODE_FIELD) ?? '').trim();
    if (!code) return;

    const squash = (value: string) => value.replace(/\s+/g, '').toUpperCase();
    if (!note || !squash(note).includes(squash(code))) {
      throw new BadRequestException({
        code: 'TRANSFER_CODE_REQUIRED',
        message: 'يُرجى كتابة كود التحويل الموجود في بيانات الدفع داخل خانة الملاحظة',
      });
    }
  }

  private async verifyReceipt(platformId: string, orderId: string, key: string): Promise<string> {
    const missing = () => new BadRequestException({ code: 'RECEIPT_REQUIRED', message: 'ارفع صورة إيصال التحويل' });

    const prefix = paymentProofPrefix(platformId, orderId);
    const name = key?.startsWith(prefix) ? key.slice(prefix.length) : '';
    if (!/^[a-z0-9]+\.(?:jpg|png|webp)$/.test(name)) throw missing();

    const object = await this.awsS3Service.headObject(key);
    if (!object) throw missing();
    if (object.sizeInBytes < 1 || object.sizeInBytes > PAYMENT_PROOF_MAX_BYTES) throw missing();
    if (object.contentType && !object.contentType.startsWith('image/')) throw missing();

    return key;
  }
}
