import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { TUITION_CASH, TUITION_LIMITS } from 'src/shared/constants';
import { endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { TuitionCashClose, TuitionCashCloseDocument } from '../schemas/tuition-cash-close.schema';
import { TuitionCounter, TuitionCounterDocument, TuitionPayment, TuitionPaymentDocument } from '../schemas/tuition-payment.schema';
import { cashDiff, Denomination, drawerSummary, normalizeDenominations } from '../utils/cash-close.util';
import { cairoMonth, isMonth, monthDays } from '../utils/tuition.util';
import { TuitionCashCloseStatus } from '@academyos/enums';

export interface CloseCashInput {
  countedMinor: number;
  expectedSeenMinor: number;
  denominations?: Denomination[] | null;
  note?: string | null;
  idempotencyKey: string;
}

export interface OpenDrawer {
  collector: string;
  name: string;
  receipts: number;
  expectedMinor: number;
  from: Date | null;
}

const STUDENT_REF = { path: 'student', select: 'displayName studentCode account', populate: { path: 'account', select: 'fullname' } };

@Injectable()
export class TuitionCashService {
  constructor(
    @InjectModel(TuitionCashClose.name) private readonly closes: Model<TuitionCashCloseDocument>,
    @InjectModel(TuitionPayment.name) private readonly payments: Model<TuitionPaymentDocument>,
    @InjectModel(TuitionCounter.name) private readonly counters: Model<TuitionCounterDocument>,
  ) {}

  async drawerTotal(platformId: string, userId: string): Promise<{ expectedMinor: number; receipts: number; currency: string | null }> {
    const [row] = await this.payments.aggregate<{ expected: number; receipts: number; currency: string | null }>([
      { $match: { platform: new Types.ObjectId(platformId), collectedBy: new Types.ObjectId(userId), cashClose: null, reversedAt: null } },
      { $group: { _id: null, expected: { $sum: '$amountMinor' }, receipts: { $sum: 1 }, currency: { $first: '$currency' } } },
    ]);
    return { expectedMinor: row?.expected ?? 0, receipts: row?.receipts ?? 0, currency: row?.currency ?? null };
  }

  async drawer(platformId: string, userId: string) {
    const filter = { platform: new Types.ObjectId(platformId), collectedBy: new Types.ObjectId(userId), cashClose: null };
    const [rows, list] = await Promise.all([
      this.payments.find(filter).select('amountMinor reversedAt createdAt currency').lean(),
      this.payments.find(filter).sort({ createdAt: -1 }).limit(TUITION_CASH.drawerList).populate(STUDENT_REF).exec(),
    ]);
    return { ...drawerSummary(rows), currency: rows[0]?.currency ?? null, payments: list };
  }

  async openDrawers(platformId: string): Promise<OpenDrawer[]> {
    const rows = await this.payments.aggregate<{ _id: Types.ObjectId; receipts: number; expectedMinor: number; from: Date; name?: string }>([
      { $match: { platform: new Types.ObjectId(platformId), cashClose: null } },
      {
        $group: {
          _id: '$collectedBy',
          receipts: { $sum: 1 },
          expectedMinor: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$reversedAt', null] }, null] }, '$amountMinor', 0] } },
          from: { $min: '$createdAt' },
        },
      },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user', pipeline: [{ $project: { fullname: 1 } }] } },
      { $addFields: { name: { $first: '$user.fullname' } } },
      { $sort: { expectedMinor: -1 } },
    ]);
    return rows.map((row) => ({ collector: String(row._id), name: row.name ?? '—', receipts: row.receipts, expectedMinor: row.expectedMinor, from: row.from ?? null }));
  }

  async close(platformId: string, userId: string, input: CloseCashInput): Promise<TuitionCashCloseDocument> {
    const platform = new Types.ObjectId(platformId);
    const collector = new Types.ObjectId(userId);
    const key = String(input.idempotencyKey ?? '').trim().slice(0, 80);
    if (!key) throw new BadRequestException('طلب غير صالح');
    const existing = await this.closes.findOne({ platform, idempotencyKey: key });
    if (existing) return existing;

    const counted = input.countedMinor;
    if (!Number.isInteger(counted) || counted < 0 || counted > TUITION_CASH.maxCountedMinor) throw new BadRequestException('المبلغ المعدود غير صالح');
    const denominations = normalizeDenominations(input.denominations, counted);
    if (typeof denominations === 'string') throw new BadRequestException(denominations);
    const note = (input.note ?? '').trim().slice(0, TUITION_CASH.note) || null;
    if (counted !== input.expectedSeenMinor && !note) throw new BadRequestException('يُرجى كتابة سبب الفرق بين المعدود والمتوقّع');

    const cutoff = new Date();
    let close: TuitionCashCloseDocument;
    try {
      close = await this.closes.create({
        platform,
        collector,
        currency: 'EGP',
        to: cutoff,
        receipts: 0,
        expectedMinor: 0,
        countedMinor: counted,
        diffMinor: 0,
        denominations,
        note,
        idempotencyKey: key,
      });
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
      const first = await this.closes.findOne({ platform, idempotencyKey: key });
      if (first) return first;
      throw error;
    }

    const undo = async () => {
      await this.payments.updateMany({ platform, cashClose: close._id }, { $set: { cashClose: null } });
      await this.closes.deleteOne({ _id: close._id });
    };
    await this.payments.updateMany({ platform, collectedBy: collector, cashClose: null, createdAt: { $lte: cutoff } }, { $set: { cashClose: close._id } });
    const linked = await this.payments.find({ platform, cashClose: close._id }).select('amountMinor reversedAt createdAt currency').lean();
    const summary = drawerSummary(linked);
    if (!summary.receipts) {
      await undo();
      throw new BadRequestException({ code: 'TUITION_NOTHING_TO_CLOSE', message: 'لا توجد إيصالات مفتوحة لتقفيلها' });
    }
    if (summary.expectedMinor !== input.expectedSeenMinor) {
      await undo();
      throw new ConflictException({
        code: 'TUITION_DRAWER_CHANGED',
        message: 'تغيّرت إيصالات الخزنة أثناء العدّ — يُرجى مراجعة المبلغ المتوقّع والتقفيل من جديد',
        details: { expectedMinor: summary.expectedMinor },
      });
    }

    const counter = await this.counters.findOneAndUpdate({ platform }, { $inc: { closeSeq: 1 } }, { upsert: true, new: true });
    const diff = cashDiff(summary.expectedMinor, counted);
    const saved = await this.closes.findOneAndUpdate(
      { _id: close._id },
      {
        $set: {
          closeNo: counter.closeSeq,
          currency: linked[0].currency,
          from: summary.from,
          receipts: summary.receipts,
          reversed: summary.reversed,
          expectedMinor: summary.expectedMinor,
          diffMinor: diff.diffMinor,
          payments: linked.map((row) => row._id),
        },
      },
      { new: true },
    );
    return saved!;
  }

  async list(platformId: string, filter: { status?: TuitionCashCloseStatus | null; collector?: string | null; month?: string | null }) {
    const query: Record<string, unknown> = { platform: new Types.ObjectId(platformId), closeNo: { $type: 'number' } };
    if (filter.status) query.status = filter.status;
    if (filter.collector && Types.ObjectId.isValid(filter.collector)) query.collector = new Types.ObjectId(filter.collector);
    if (filter.month && isMonth(filter.month)) {
      const days = monthDays(filter.month);
      query.createdAt = { $gte: startOfCairoDay(days.first), $lt: endOfCairoDay(days.last) };
    }
    return this.closes.find(query).sort({ createdAt: -1 }).limit(200).populate('collector', 'fullname').populate('confirmedBy', 'fullname').populate('reopenedBy', 'fullname').exec();
  }

  async overview(platformId: string, now = new Date()) {
    const platform = new Types.ObjectId(platformId);
    const month = cairoMonth(now);
    const start = startOfCairoDay(monthDays(month).first);
    const [pending, monthRows] = await Promise.all([
      this.closes.find({ platform, status: TuitionCashCloseStatus.SUBMITTED, closeNo: { $type: 'number' } }).select('countedMinor').lean(),
      this.closes
        .find({ platform, status: { $ne: TuitionCashCloseStatus.REOPENED }, closeNo: { $type: 'number' }, createdAt: { $gte: start } })
        .select('diffMinor countedMinor')
        .lean(),
    ]);
    return {
      month,
      pending: pending.length,
      pendingMinor: pending.reduce((sum, row) => sum + row.countedMinor, 0),
      monthCountedMinor: monthRows.reduce((sum, row) => sum + row.countedMinor, 0),
      monthDiffMinor: monthRows.reduce((sum, row) => sum + row.diffMinor, 0),
      monthShortCount: monthRows.filter((row) => row.diffMinor < 0).length,
    };
  }

  pendingCount(platformId: string): Promise<number> {
    return this.closes.countDocuments({ platform: new Types.ObjectId(platformId), status: TuitionCashCloseStatus.SUBMITTED, closeNo: { $type: 'number' } });
  }

  async get(platformId: string, closeId: string, onlyCollector: string | null) {
    const close = Types.ObjectId.isValid(closeId)
      ? await this.closes
          .findOne({ _id: new Types.ObjectId(closeId), platform: new Types.ObjectId(platformId), closeNo: { $type: 'number' } })
          .populate('collector', 'fullname')
          .populate('confirmedBy', 'fullname')
          .populate('reopenedBy', 'fullname')
          .exec()
      : null;
    if (!close || (onlyCollector && String((close.collector as unknown as { _id: unknown })._id ?? close.collector) !== onlyCollector)) {
      throw new NotFoundException('التقفيلة غير موجودة');
    }
    const payments = await this.payments.find({ _id: { $in: close.payments }, platform: close.platform }).sort({ createdAt: 1 }).populate(STUDENT_REF).exec();
    return { close, payments };
  }

  async confirm(platformId: string, userId: string, closeId: string, note: string | null, selfAllowed: boolean) {
    const filter: Record<string, unknown> = { _id: this.id(closeId), platform: new Types.ObjectId(platformId), status: TuitionCashCloseStatus.SUBMITTED };
    if (!selfAllowed) filter.collector = { $ne: new Types.ObjectId(userId) };
    const updated = await this.closes.findOneAndUpdate(
      filter,
      { $set: { status: TuitionCashCloseStatus.CONFIRMED, confirmedAt: new Date(), confirmedBy: new Types.ObjectId(userId), confirmNote: (note ?? '').trim().slice(0, TUITION_CASH.note) || null } },
      { new: true },
    );
    if (updated) return updated;
    await this.explain(platformId, userId, closeId, selfAllowed);
  }

  async reopen(platformId: string, userId: string, closeId: string, reason: string) {
    const why = (reason ?? '').trim().slice(0, TUITION_LIMITS.reason);
    if (!why) throw new BadRequestException('يُرجى كتابة سبب إعادة فتح التقفيلة');
    const platform = new Types.ObjectId(platformId);
    const updated = await this.closes.findOneAndUpdate(
      { _id: this.id(closeId), platform, status: TuitionCashCloseStatus.SUBMITTED },
      { $set: { status: TuitionCashCloseStatus.REOPENED, reopenedAt: new Date(), reopenedBy: new Types.ObjectId(userId), reopenReason: why } },
      { new: true },
    );
    if (!updated) {
      await this.explain(platformId, userId, closeId, true);
      return;
    }
    await this.payments.updateMany({ platform, cashClose: updated._id }, { $set: { cashClose: null } });
    return updated;
  }

  private id(value: string) {
    if (!Types.ObjectId.isValid(value)) throw new NotFoundException('التقفيلة غير موجودة');
    return new Types.ObjectId(value);
  }

  private async explain(platformId: string, userId: string, closeId: string, selfAllowed: boolean): Promise<never> {
    const close = await this.closes.findOne({ _id: this.id(closeId), platform: new Types.ObjectId(platformId) }).select('status collector').lean();
    if (!close) throw new NotFoundException('التقفيلة غير موجودة');
    if (close.status === TuitionCashCloseStatus.CONFIRMED) throw new BadRequestException({ code: 'TUITION_CLOSE_FINAL', message: 'التقفيلة مؤكّدة ولا يمكن تغييرها' });
    if (close.status === TuitionCashCloseStatus.REOPENED) throw new BadRequestException('أُعيد فتح هذه التقفيلة من قبل');
    if (!selfAllowed && String(close.collector) === userId) {
      throw new ForbiddenException({ code: 'TUITION_CLOSE_SELF', message: 'لا يمكنك تأكيد تقفيلة خزنتك — يؤكّدها مدير آخر' });
    }
    throw new ConflictException('تغيّرت حالة التقفيلة — يُرجى التحديث');
  }
}
