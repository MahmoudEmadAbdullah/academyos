import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TUITION_LIMITS } from 'src/shared/constants';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionCounter, TuitionCounterDocument, TuitionPayment, TuitionPaymentDocument } from '../schemas/tuition-payment.schema';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { chargeRemaining, chargeState } from '../utils/tuition.util';
import { TuitionMethod } from '@academyos/enums';

export interface CollectTuitionInput {
  student: string;
  allocations: { charge: string; amountMinor: number }[];
  idempotencyKey: string;
}

@Injectable()
export class CollectTuitionService {
  constructor(
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionPayment.name) private readonly payments: Model<TuitionPaymentDocument>,
    @InjectModel(TuitionCounter.name) private readonly counters: Model<TuitionCounterDocument>,
  ) {}

  async execute(platformId: string, userId: string, input: CollectTuitionInput): Promise<TuitionPaymentDocument> {
    const platform = new Types.ObjectId(platformId);
    const key = String(input.idempotencyKey ?? '').trim().slice(0, 80);
    if (!key) throw new BadRequestException('طلب غير صالح');
    const existing = await this.payments.findOne({ platform, idempotencyKey: key });
    if (existing) return existing;

    if (!Types.ObjectId.isValid(input.student)) throw new NotFoundException('الطالب غير موجود');
    const student = new Types.ObjectId(input.student);
    const rows = input.allocations.filter((row) => Types.ObjectId.isValid(row.charge));
    if (!rows.length || rows.length > TUITION_LIMITS.allocations || rows.length !== input.allocations.length) {
      throw new BadRequestException('يُرجى اختيار ما يُراد تحصيله');
    }
    if (new Set(rows.map((row) => row.charge)).size !== rows.length) throw new BadRequestException('يُرجى اختيار ما يُراد تحصيله');
    const total = rows.reduce((sum, row) => sum + Math.round(row.amountMinor), 0);
    if (rows.some((row) => !(Math.round(row.amountMinor) > 0)) || total > TUITION_LIMITS.maxPaymentMinor) {
      throw new BadRequestException('يُرجى إدخال مبلغ صحيح');
    }

    const charges = await this.charges.find({ _id: { $in: rows.map((row) => new Types.ObjectId(row.charge)) }, platform, student });
    if (charges.length !== rows.length) throw new NotFoundException('المطلوب غير موجود');
    const currency = charges[0].currency;
    if (charges.some((row) => row.currency !== currency)) throw new BadRequestException('طلب غير صالح');
    for (const row of rows) {
      const charge = charges.find((item) => String(item._id) === row.charge)!;
      if (chargeState(charge) === 'decision') throw new BadRequestException({ code: 'TUITION_DECISION_REQUIRED', message: 'يُرجى قرار الإدارة أولًا: السعر كاملًا أو بخصم' });
      if (Math.round(row.amountMinor) > chargeRemaining(charge)) throw new BadRequestException('المبلغ أكبر من المطلوب');
    }

    const done: { charge: Types.ObjectId; amountMinor: number }[] = [];
    const rollback = () =>
      Promise.all(done.map((row) => this.charges.updateOne({ _id: row.charge }, { $inc: { paidMinor: -row.amountMinor } })));
    for (const row of rows) {
      const amount = Math.round(row.amountMinor);
      const id = new Types.ObjectId(row.charge);
      const updated = await this.charges.updateOne(
        {
          _id: id,
          platform,
          needsDecision: false,
          $expr: { $lte: [{ $add: ['$paidMinor', amount] }, { $subtract: ['$amountMinor', '$discountMinor'] }] },
        },
        { $inc: { paidMinor: amount } },
      );
      if (!updated.modifiedCount) {
        await rollback();
        throw new ConflictException({ code: 'TUITION_CHARGE_CHANGED', message: 'تغيّر المطلوب للتوّ — يُرجى إعادة التحميل' });
      }
      done.push({ charge: id, amountMinor: amount });
    }

    const counter = await this.counters.findOneAndUpdate({ platform }, { $inc: { seq: 1 } }, { upsert: true, new: true });
    try {
      const payment = await this.payments.create({
        platform,
        student,
        receiptNo: counter.seq,
        amountMinor: total,
        currency,
        method: TuitionMethod.CASH,
        allocations: done,
        collectedBy: new Types.ObjectId(userId),
        idempotencyKey: key,
      });
      noteAudit({ account: input.student, subject: `#${payment.receiptNo}`, amountMinor: total, currency });
      return payment;
    } catch (error) {
      await rollback();
      if ((error as { code?: number }).code === 11000) {
        const first = await this.payments.findOne({ platform, idempotencyKey: key });
        if (first) return first;
      }
      throw error;
    }
  }
}
