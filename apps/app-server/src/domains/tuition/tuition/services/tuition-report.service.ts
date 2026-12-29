import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CAIRO_TIMEZONE, cairoDay, endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { fillSeries, resolveOverviewRange } from 'src/shared/utils/day-series.util';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPayment, TuitionPaymentDocument } from '../schemas/tuition-payment.schema';
import { changeRatio, collectionRate, monthStart, reportMonths } from '../utils/tuition-report.util';
import { cairoMonth } from '../utils/tuition.util';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';

type Ref = { _id: string; name: string };
const REMAINING = { $subtract: [{ $subtract: ['$amountMinor', '$discountMinor'] }, '$paidMinor'] };

export interface CourseLine {
  course: Ref;
  group: Ref | null;
  collectedMinor: number;
  expectedMinor: number;
  paidMinor: number;
  rate: number | null;
  owing: number;
}

export const SUBSCRIPTIONS_LINE = 'subscriptions';

@Injectable()
export class TuitionReportService {
  constructor(
    @InjectModel(TuitionPayment.name) private readonly payments: Model<TuitionPaymentDocument>,
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async monthPulse(platformId: string, now = new Date()): Promise<{ collectedMinor: number; receipts: number; rate: number | null; change: number | null }> {
    const platform = new Types.ObjectId(platformId);
    const today = cairoDay(now);
    const start = startOfCairoDay(monthStart(today));
    const previousStart = new Date(start.getTime() - (now.getTime() - start.getTime()));
    const sumBetween = (from: Date, to: Date) =>
      this.payments.aggregate<{ total: number; receipts: number }>([
        { $match: { platform, createdAt: { $gte: from, $lt: to }, reversedAt: null } },
        { $group: { _id: null, total: { $sum: '$amountMinor' }, receipts: { $sum: 1 } } },
      ]);
    const [[current], [previous], [due]] = await Promise.all([
      sumBetween(start, now),
      sumBetween(previousStart, start),
      this.charges.aggregate<{ expected: number; paid: number }>([
        { $match: { platform, month: today.slice(0, 7), needsDecision: { $ne: true } } },
        { $group: { _id: null, expected: { $sum: { $subtract: ['$amountMinor', '$discountMinor'] } }, paid: { $sum: '$paidMinor' } } },
      ]),
    ]);
    const collected = current?.total ?? 0;
    return {
      collectedMinor: collected,
      receipts: current?.receipts ?? 0,
      rate: collectionRate(due?.paid ?? 0, due?.expected ?? 0),
      change: changeRatio(collected, previous?.total ?? 0),
    };
  }

  async collectedByDay(platformId: string, from: Date, to: Date): Promise<Map<string, number>> {
    const rows = await this.payments.aggregate<{ _id: string; total: number }>([
      { $match: { platform: new Types.ObjectId(platformId), createdAt: { $gte: from, $lt: to }, reversedAt: null } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: CAIRO_TIMEZONE } }, total: { $sum: '$amountMinor' } } },
    ]);
    return new Map(rows.map((row) => [row._id, row.total]));
  }

  async execute(platformId: string, currency: string | null, input: { from?: string | null; to?: string | null }, now = new Date()) {
    const platform = new Types.ObjectId(platformId);
    const range = resolveOverviewRange(input.from || monthStart(cairoDay(now)), input.to, now);
    const days = range.days;
    const start = startOfCairoDay(days[0]);
    const end = endOfCairoDay(days[days.length - 1]);
    const previousStart = startOfCairoDay(range.previousDays[0]);
    const months = reportMonths(days);
    if (currency) await this.ensureTuitionChargesService.forMonths(platformId, currency, months);

    const inRange = { platform, createdAt: { $gte: start, $lt: end } };
    const [daily, previous, collectors, allocations, monthCharges, discounts, arrears] = await Promise.all([
      this.payments.aggregate<{ _id: string; value: number; receipts: number }>([
        { $match: { ...inRange, reversedAt: null } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: CAIRO_TIMEZONE } },
            value: { $sum: '$amountMinor' },
            receipts: { $sum: 1 },
          },
        },
      ]),
      this.payments.aggregate<{ total: number }>([
        { $match: { platform, createdAt: { $gte: previousStart, $lt: start }, reversedAt: null } },
        { $group: { _id: null, total: { $sum: '$amountMinor' } } },
      ]),
      this.payments.aggregate<{ _id: Types.ObjectId; collected: number; receipts: number; reversed: number; reversedMinor: number; name?: string }>([
        { $match: inRange },
        {
          $group: {
            _id: '$collectedBy',
            collected: { $sum: { $cond: [{ $ifNull: ['$reversedAt', false] }, 0, '$amountMinor'] } },
            receipts: { $sum: { $cond: [{ $ifNull: ['$reversedAt', false] }, 0, 1] } },
            reversed: { $sum: { $cond: [{ $ifNull: ['$reversedAt', false] }, 1, 0] } },
            reversedMinor: { $sum: { $cond: [{ $ifNull: ['$reversedAt', false] }, '$amountMinor', 0] } },
          },
        },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user', pipeline: [{ $project: { fullname: 1 } }] } },
        { $addFields: { name: { $first: '$user.fullname' } } },
        { $sort: { collected: -1 } },
      ]),
      this.payments.aggregate<{ _id: { course: Types.ObjectId; group: Types.ObjectId | null }; collected: number }>([
        { $match: { ...inRange, reversedAt: null } },
        { $unwind: '$allocations' },
        { $lookup: { from: 'tuition_charges', localField: 'allocations.charge', foreignField: '_id', as: 'charge', pipeline: [{ $project: { course: 1, group: 1 } }] } },
        { $unwind: '$charge' },
        { $group: { _id: { course: '$charge.course', group: '$charge.group' }, collected: { $sum: '$allocations.amountMinor' } } },
      ]),
      this.charges.aggregate<{ _id: { course: Types.ObjectId; group: Types.ObjectId | null }; expected: number; paid: number; owing: Types.ObjectId[] }>([
        { $match: { platform, month: { $in: months }, needsDecision: { $ne: true } } },
        {
          $group: {
            _id: { course: '$course', group: '$group' },
            expected: { $sum: { $subtract: ['$amountMinor', '$discountMinor'] } },
            paid: { $sum: '$paidMinor' },
            owing: { $addToSet: { $cond: [{ $gt: [REMAINING, 0] }, '$student', null] } },
          },
        },
      ]),
      this.charges
        .find({
          platform,
          discountMinor: { $gt: 0 },
          $or: [{ discountAt: { $gte: start, $lt: end } }, { discountAt: null, updatedAt: { $gte: start, $lt: end } }],
        })
        .sort({ discountAt: -1, updatedAt: -1 })
        .limit(300)
        .populate({ path: 'student', select: 'displayName studentCode account', populate: { path: 'account', select: 'fullname' } })
        .populate('course', 'title')
        .populate('group', 'name')
        .populate('discountBy', 'fullname')
        .lean(),
      this.charges.aggregate<{ _id: string; due: number; students: Types.ObjectId[] }>([
        { $match: { platform, month: { $lt: cairoMonth(now) }, needsDecision: { $ne: true }, $expr: { $gt: [REMAINING, 0] } } },
        { $group: { _id: '$month', due: { $sum: REMAINING }, students: { $addToSet: '$student' } } },
        { $sort: { _id: -1 } },
      ]),
    ]);

    const courseIds = new Set<string>();
    const groupIds = new Set<string>();
    for (const row of [...allocations, ...monthCharges]) {
      if (row._id.course) courseIds.add(String(row._id.course));
      if (row._id.group) groupIds.add(String(row._id.group));
    }
    const [courseDocs, groupDocs] = await Promise.all([
      this.connection.model('Course').find({ _id: { $in: [...courseIds].map((id) => new Types.ObjectId(id)) } }).select('title').lean<{ _id: unknown; title: string }[]>(),
      this.connection.model('StudentGroup').find({ _id: { $in: [...groupIds].map((id) => new Types.ObjectId(id)) } }).select('name').lean<{ _id: unknown; name: string }[]>(),
    ]);
    const courseName = new Map(courseDocs.map((row) => [String(row._id), row.title]));
    const groupName = new Map(groupDocs.map((row) => [String(row._id), row.name]));

    const lines = new Map<string, CourseLine & { owingSet: Set<string> }>();
    const lineOf = (course: Types.ObjectId | null, group: Types.ObjectId | null) => {
      const key = `${course ?? SUBSCRIPTIONS_LINE}:${group ?? ''}`;
      let line = lines.get(key);
      if (!line) {
        line = {
          course: course ? { _id: String(course), name: courseName.get(String(course)) ?? '—' } : { _id: SUBSCRIPTIONS_LINE, name: 'اشتراكات خاصّة' },
          group: group ? { _id: String(group), name: groupName.get(String(group)) ?? '—' } : null,
          collectedMinor: 0,
          expectedMinor: 0,
          paidMinor: 0,
          rate: null,
          owing: 0,
          owingSet: new Set(),
        };
        lines.set(key, line);
      }
      return line;
    };
    for (const row of allocations) lineOf(row._id.course, row._id.group).collectedMinor += row.collected;
    for (const row of monthCharges) {
      const line = lineOf(row._id.course, row._id.group);
      line.expectedMinor += row.expected;
      line.paidMinor += row.paid;
      for (const student of row.owing) if (student) line.owingSet.add(String(student));
    }
    const groups = [...lines.values()].map(({ owingSet, ...line }) => ({ ...line, owing: owingSet.size, rate: collectionRate(line.paidMinor, line.expectedMinor) }));

    const byCourse = new Map<string, CourseLine & { owingSet: Set<string> }>();
    for (const line of lines.values()) {
      const entry = byCourse.get(line.course._id) ?? { ...line, group: null, collectedMinor: 0, expectedMinor: 0, paidMinor: 0, owing: 0, owingSet: new Set<string>() };
      entry.collectedMinor += line.collectedMinor;
      entry.expectedMinor += line.expectedMinor;
      entry.paidMinor += line.paidMinor;
      for (const student of line.owingSet) entry.owingSet.add(student);
      byCourse.set(line.course._id, entry);
    }
    const courses = [...byCourse.values()]
      .map(({ owingSet, ...line }) => ({ ...line, owing: owingSet.size, rate: collectionRate(line.paidMinor, line.expectedMinor) }))
      .sort((a, b) => b.collectedMinor - a.collectedMinor || b.expectedMinor - a.expectedMinor);

    const series = fillSeries(days, daily);
    const receiptsSeries = fillSeries(days, daily.map((row) => ({ _id: row._id, value: row.receipts })));
    const collected = series.reduce((sum, value) => sum + value, 0);
    const previousTotal = previous[0]?.total ?? 0;
    const expected = groups.reduce((sum, line) => sum + line.expectedMinor, 0);
    const paidOfExpected = groups.reduce((sum, line) => sum + line.paidMinor, 0);
    const discountRows = discounts.map((row) => {
      const student = row.student as unknown as { _id: unknown; displayName?: string; studentCode?: string; account?: { fullname?: string } } | null;
      const course = row.course as unknown as { _id: unknown; title?: string } | null;
      const group = row.group as unknown as { _id: unknown; name?: string } | null;
      return {
        charge: String(row._id),
        student: student?.displayName || student?.account?.fullname || '—',
        studentCode: student?.studentCode ?? null,
        course: course?.title ?? '—',
        group: group?.name ?? null,
        month: row.month,
        amountMinor: row.discountMinor,
        reason: row.discountReason,
        by: (row.discountBy as unknown as { fullname?: string } | null)?.fullname ?? null,
        at: row.discountAt ?? row.updatedAt ?? null,
      };
    });
    const arrearsStudents = new Set(arrears.flatMap((row) => row.students.map(String)));

    return {
      from: days[0],
      to: days[days.length - 1],
      months,
      totals: {
        collectedMinor: collected,
        receipts: receiptsSeries.reduce((sum, value) => sum + value, 0),
        previousMinor: previousTotal,
        change: changeRatio(collected, previousTotal),
        reversedMinor: collectors.reduce((sum, row) => sum + row.reversedMinor, 0),
        reversed: collectors.reduce((sum, row) => sum + row.reversed, 0),
        discountMinor: discountRows.reduce((sum, row) => sum + row.amountMinor, 0),
        discounts: discountRows.length,
        expectedMinor: expected,
        paidOfExpectedMinor: paidOfExpected,
        rate: collectionRate(paidOfExpected, expected),
        arrearsMinor: arrears.reduce((sum, row) => sum + row.due, 0),
        arrearsStudents: arrearsStudents.size,
      },
      daily: days.map((day, index) => ({ day, collectedMinor: series[index], receipts: receiptsSeries[index] })),
      courses,
      groups: groups.filter((line) => line.group).sort((a, b) => (a.rate ?? 2) - (b.rate ?? 2) || b.expectedMinor - a.expectedMinor),
      collectors: collectors.map((row) => ({
        user: String(row._id),
        name: row.name ?? '—',
        collectedMinor: row.collected,
        receipts: row.receipts,
        reversed: row.reversed,
        reversedMinor: row.reversedMinor,
      })),
      discounts: discountRows,
      arrears: arrears.map((row) => ({ month: row._id, dueMinor: row.due, students: row.students.length })),
    };
  }
}
