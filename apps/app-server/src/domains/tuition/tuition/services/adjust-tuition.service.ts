import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TUITION_LIMITS } from 'src/shared/constants';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPayment, TuitionPaymentDocument } from '../schemas/tuition-payment.schema';
import { discountError } from '../utils/tuition.util';

@Injectable()
export class AdjustTuitionService {
  constructor(
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionPayment.name) private readonly payments: Model<TuitionPaymentDocument>,
  ) {}

  async setDiscount(platformId: string, userId: string, chargeId: string, discountMinor: number, reason: string | null): Promise<TuitionChargeDocument> {
    const platform = new Types.ObjectId(platformId);
    const charge = Types.ObjectId.isValid(chargeId) ? await this.charges.findOne({ _id: new Types.ObjectId(chargeId), platform }) : null;
    if (!charge) throw new NotFoundException('المطلوب غير موجود');
    const discount = Math.round(discountMinor);
    const error = discountError(charge, discount);
    if (error === 'invalid') throw new BadRequestException('قيمة الخصم غير صالحة');
    if (error === 'below_paid') throw new BadRequestException('الخصم يجعل المطلوب أقل مما دُفع بالفعل');
    const why = (reason ?? '').trim().slice(0, TUITION_LIMITS.reason);
    if (discount > 0 && !why) throw new BadRequestException('يُرجى كتابة سبب الخصم');

    const saved = await this.charges.findOneAndUpdate(
      { _id: charge._id, platform, paidMinor: { $lte: charge.amountMinor - discount } },
      { $set: { discountMinor: discount, discountReason: discount ? why : null, discountBy: new Types.ObjectId(userId), discountAt: new Date(), needsDecision: false } },
      { new: true },
    );
    if (!saved) throw new ConflictException({ code: 'TUITION_CHARGE_CHANGED', message: 'تغيّر المطلوب للتوّ — يُرجى إعادة التحميل' });
    noteAudit({
      account: String(charge.student),
      subject: charge.month ?? null,
      changes: [{ field: 'due', before: String(charge.amountMinor - charge.discountMinor), after: String(charge.amountMinor - discount) }],
      reason: discount ? why : null,
      currency: charge.currency,
    });
    return saved;
  }

  async reverse(platformId: string, userId: string, paymentId: string, reason: string): Promise<TuitionPaymentDocument> {
    const platform = new Types.ObjectId(platformId);
    const why = (reason ?? '').trim().slice(0, TUITION_LIMITS.reason);
    if (!why) throw new BadRequestException('يُرجى كتابة سبب إلغاء الإيصال');
    const payment = Types.ObjectId.isValid(paymentId)
      ? await this.payments.findOneAndUpdate(
          { _id: new Types.ObjectId(paymentId), platform, reversedAt: null, cashClose: null },
          { $set: { reversedAt: new Date(), reversedBy: new Types.ObjectId(userId), reverseReason: why } },
          { new: true },
        )
      : null;
    if (!payment) {
      const closed = Types.ObjectId.isValid(paymentId)
        ? await this.payments.findOne({ _id: new Types.ObjectId(paymentId), platform, reversedAt: null, cashClose: { $ne: null } }).select('_id').lean()
        : null;
      if (closed) {
        throw new BadRequestException({
          code: 'TUITION_PAYMENT_CLOSED',
          message: 'الإيصال ضمن تقفيلة خزنة — يُرجى إعادة فتح التقفيلة أولًا إن لم تُؤكَّد بعد',
        });
      }
      throw new NotFoundException('الإيصال غير موجود أو أُلغي من قبل');
    }
    await Promise.all(payment.allocations.map((row) => this.charges.updateOne({ _id: row.charge, platform }, { $inc: { paidMinor: -row.amountMinor } })));
    noteAudit({ account: String(payment.student), subject: `#${payment.receiptNo}`, reason: why, amountMinor: payment.amountMinor, currency: payment.currency });
    return payment;
  }
}
