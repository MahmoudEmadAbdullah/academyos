import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AttendanceRecord, AttendanceRecordDocument } from 'src/domains/attendance/attendance/schemas/attendance-record.schema';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GroupMembershipLogService } from 'src/domains/courses/access/services/group-membership-log.service';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { TUITION_LIMITS, TUITION_REMIND } from 'src/shared/constants';
import { cairoDay, endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPrice, TuitionPriceDocument } from '../schemas/tuition-price.schema';
import { StudentSubscription, StudentSubscriptionDocument } from '../schemas/student-subscription.schema';
import { isFrozen, percentOff, plannedCharges, type SubscriptionLike } from '../utils/subscription.util';
import { cairoMonth, midMonthJoin, monthDays, monthlyChargeKey, sessionChargeKey } from '../utils/tuition.util';
import { SUBSCRIPTION_LIMITS } from '@academyos/constants';
import {
  AttendanceStatus,
  ClassSessionStatus,
  PlatformAccountStatus,
  StudentSubscriptionBilling,
  TuitionKind,
} from '@academyos/enums';

interface GroupTerms {
  percent: number;
  reason: string | null;
  freezes: { from: string; until: string }[];
}

const previousMonth = (month: string) => {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon - 2, 1)).toISOString().slice(0, 7);
};

@Injectable()
export class EnsureTuitionChargesService {
  private readonly logger = new Logger(EnsureTuitionChargesService.name);
  private readonly lastMonthRun = new Map<string, number>();

  constructor(
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionPrice.name) private readonly prices: Model<TuitionPriceDocument>,
    @InjectModel(ClassSession.name) private readonly sessions: Model<ClassSessionDocument>,
    @InjectModel(AttendanceRecord.name) private readonly records: Model<AttendanceRecordDocument>,
    @InjectModel(PlatformAccount.name) private readonly accounts: Model<PlatformAccountDocument>,
    @InjectModel(StudentSubscription.name) private readonly subscriptions: Model<StudentSubscriptionDocument>,
    private readonly groupMembershipLogService: GroupMembershipLogService,
  ) {}

  private async groupTerms(platform: Types.ObjectId, student?: Types.ObjectId): Promise<Map<string, GroupTerms>> {
    const rows = await this.subscriptions
      .find({ platform, billing: StudentSubscriptionBilling.GROUP, cancelledAt: null, ...(student ? { student } : {}) })
      .select('student group discountPercent discountReason freezes')
      .lean();
    return new Map(rows.map((row) => [`${row.student}:${row.group}`, { percent: row.discountPercent ?? 0, reason: row.discountReason ?? null, freezes: row.freezes ?? [] }]));
  }

  private applyTerms(terms: GroupTerms | undefined, month: string | null, doc: Partial<TuitionCharge>): Partial<TuitionCharge> | null {
    if (!terms) return doc;
    if (month && doc.kind === TuitionKind.MONTHLY && isFrozen(month, terms.freezes)) return null;
    const discount = percentOff(doc.amountMinor ?? 0, terms.percent);
    return discount ? { ...doc, discountMinor: discount, discountReason: terms.reason ?? 'خصم دائم في الاشتراك', discountAt: new Date() } : doc;
  }

  async forSubscriptions(platformId: string, filter: { student?: string; ids?: string[] } = {}, now = new Date()): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    const rows = await this.subscriptions
      .find({
        platform,
        billing: { $in: [StudentSubscriptionBilling.ONCE, StudentSubscriptionBilling.FOREVER, StudentSubscriptionBilling.MONTHLY] },
        ...(filter.student ? { student: new Types.ObjectId(filter.student) } : {}),
        ...(filter.ids ? { _id: { $in: filter.ids.map((id) => new Types.ObjectId(id)) } } : {}),
      })
      .lean();
    const inserts: { key: string; student: Types.ObjectId; doc: Partial<TuitionCharge> }[] = [];
    for (const row of rows) {
      for (const plan of plannedCharges(row as unknown as SubscriptionLike & { _id: unknown }, now, SUBSCRIPTION_LIMITS.backfillMonths)) {
        inserts.push({
          key: plan.key,
          student: row.student as Types.ObjectId,
          doc: {
            course: row.courses?.length === 1 ? (row.courses[0] as Types.ObjectId) : null,
            group: null,
            subscription: row._id as Types.ObjectId,
            label: row.title,
            kind: plan.kind === 'monthly' ? TuitionKind.MONTHLY : TuitionKind.ONCE,
            month: plan.month,
            dueOn: plan.dueOn,
            amountMinor: plan.amountMinor,
            ...(plan.discountMinor
              ? { discountMinor: plan.discountMinor, discountReason: row.discountReason ?? 'خصم دائم في الاشتراك', discountAt: new Date() }
              : {}),
          },
        });
      }
    }
    if (inserts.length) await this.write(platform, rows[0].currency, inserts);
  }

  invalidate(platformId: string): void {
    for (const key of this.lastMonthRun.keys()) if (key.startsWith(`${platformId}:`)) this.lastMonthRun.delete(key);
  }

  static recentMonths(now = new Date()): string[] {
    const months: string[] = [cairoMonth(now)];
    while (months.length < TUITION_LIMITS.lookbackMonths) months.push(previousMonth(months[months.length - 1]));
    return months;
  }

  async forMonths(platformId: string, currency: string, months: string[], force = false): Promise<void> {
    const memo = `${platformId}:${[...months].sort().join(',')}`;
    const monthlyDue = force || Date.now() - (this.lastMonthRun.get(memo) ?? 0) >= TUITION_REMIND.ensureThrottleMs;
    if (monthlyDue) this.lastMonthRun.set(memo, Date.now());

    const platform = new Types.ObjectId(platformId);
    const prices = await this.prices.find({ platform }).lean();
    if (!prices.length || !months.length) {
      await this.forSubscriptions(platformId);
      return;
    }
    const priceOf = (course: string, group: string | null) =>
      prices.find((row) => String(row.course) === course && String(row.group ?? '') === (group ?? '')) ??
      prices.find((row) => String(row.course) === course && !row.group) ??
      null;
    const sorted = [...months].sort();
    const from = startOfCairoDay(monthDays(sorted[0]).first);
    const to = endOfCairoDay(monthDays(sorted[sorted.length - 1]).last);
    const wanted = new Set(months);
    const inserts: { key: string; student: Types.ObjectId; doc: Partial<TuitionCharge> }[] = [];

    const held = monthlyDue
      ? await this.sessions
          .find({ platform, deleted: false, status: { $ne: ClassSessionStatus.CANCELLED }, group: { $ne: null }, course: { $ne: null }, startsAt: { $gte: from, $lt: to } })
          .select('course group startsAt')
          .lean()
      : [];
    const pairs = new Map<string, { course: string; group: string; month: string }>();
    for (const row of held) {
      const month = cairoMonth(row.startsAt);
      if (!wanted.has(month)) continue;
      const price = priceOf(String(row.course), String(row.group));
      if (!price || price.kind !== TuitionKind.MONTHLY || (price.createdAt && month < cairoMonth(price.createdAt))) continue;
      pairs.set(`${row.course}:${row.group}:${month}`, { course: String(row.course), group: String(row.group), month });
    }
    const groups = [...new Set([...pairs.values()].map((row) => row.group))];
    const members = new Map<string, string[]>();
    const joinedAt = new Map<string, Map<string, Date>>();
    await Promise.all(
      groups.map(async (group) => {
        const [rows, since] = await Promise.all([
          this.accounts.find({ platform, deleted: false, status: { $ne: PlatformAccountStatus.SUSPENDED }, groups: new Types.ObjectId(group) }).select('_id').lean(),
          this.groupMembershipLogService.since(platformId, group),
        ]);
        members.set(group, rows.map((row) => String(row._id)));
        joinedAt.set(group, since);
      }),
    );
    const terms = await this.groupTerms(platform);
    for (const pair of pairs.values()) {
      const price = priceOf(pair.course, pair.group)!;
      for (const studentId of members.get(pair.group) ?? []) {
        const joined = joinedAt.get(pair.group)?.get(studentId);
        const joinedOn = midMonthJoin(joined ? cairoDay(joined) : null, pair.month);
        const doc = this.applyTerms(terms.get(`${studentId}:${pair.group}`), pair.month, {
          course: new Types.ObjectId(pair.course),
          group: new Types.ObjectId(pair.group),
          kind: TuitionKind.MONTHLY,
          month: pair.month,
          amountMinor: price.amountMinor,
          joinedOn,
          needsDecision: Boolean(joinedOn),
        });
        if (doc) inserts.push({ key: monthlyChargeKey(studentId, pair.course, pair.group, pair.month), student: new Types.ObjectId(studentId), doc });
      }
    }

    if (prices.some((row) => row.kind === TuitionKind.SESSION)) {
      const priced = new Set(prices.filter((row) => row.kind === TuitionKind.SESSION).map((row) => String(row.course)));
      const sessions = await this.sessions
        .find({ platform, deleted: false, course: { $in: [...priced].map((id) => new Types.ObjectId(id)) }, startsAt: { $gte: from, $lt: to } })
        .select('course group startsAt')
        .lean();
      const byId = new Map(sessions.filter((row) => wanted.has(cairoMonth(row.startsAt))).map((row) => [String(row._id), row]));
      const attended = byId.size
        ? await this.records
            .find({ platform, session: { $in: [...byId.keys()].map((id) => new Types.ObjectId(id)) }, status: { $in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] } })
            .select('session platformAccount')
            .lean()
        : [];
      for (const record of attended) {
        const row = byId.get(String(record.session))!;
        const price = priceOf(String(row.course), row.group ? String(row.group) : null);
        if (!price || price.kind !== TuitionKind.SESSION || (price.createdAt && row.startsAt < price.createdAt)) continue;
        const doc = this.applyTerms(row.group ? terms.get(`${record.platformAccount}:${row.group}`) : undefined, null, {
          course: row.course as Types.ObjectId,
          group: (row.group as Types.ObjectId) ?? null,
          kind: TuitionKind.SESSION,
          session: row._id as Types.ObjectId,
          month: cairoMonth(row.startsAt),
          amountMinor: price.amountMinor,
        });
        if (doc) inserts.push({ key: sessionChargeKey(String(record.platformAccount), String(row._id)), student: record.platformAccount as Types.ObjectId, doc });
      }
    }
    await this.write(platform, currency, inserts);
    await this.forSubscriptions(platformId);
  }

  private async write(platform: Types.ObjectId, currency: string, inserts: { key: string; student: Types.ObjectId; doc: Partial<TuitionCharge> }[]) {
    for (let index = 0; index < inserts.length; index += 500) {
      await this.charges
        .bulkWrite(
          inserts.slice(index, index + 500).map(({ key, student, doc }) => ({
            updateOne: {
              filter: { platform, dedupeKey: key },
              update: { $setOnInsert: { discountMinor: 0, ...doc, platform, student, currency, dedupeKey: key, paidMinor: 0 } },
              upsert: true,
            },
          })),
          { ordered: false },
        )
        .catch((error: { code?: number }) => {
          if (error.code !== 11000) this.logger.warn(`tuition charges · ${String(error)}`);
        });
    }
  }

  async forStudent(platformId: string, studentId: string, currency: string, now = new Date()): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    const student = new Types.ObjectId(studentId);
    const [account, prices, terms] = await Promise.all([
      this.accounts.findOne({ _id: student, platform, deleted: false }).select('groups').lean(),
      this.prices.find({ platform }).lean(),
      this.groupTerms(platform, student),
    ]);
    if (!account) return;
    if (!prices.length) {
      await this.forSubscriptions(platformId, { student: studentId }, now);
      return;
    }
    const priceOf = (course: string, group: string | null) =>
      prices.find((row) => String(row.course) === course && String(row.group ?? '') === (group ?? '')) ??
      prices.find((row) => String(row.course) === course && !row.group) ??
      null;

    const months: string[] = [cairoMonth(now)];
    while (months.length < TUITION_LIMITS.lookbackMonths) months.push(previousMonth(months[months.length - 1]));
    const oldest = startOfCairoDay(monthDays(months[months.length - 1]).first);
    const inserts: { key: string; doc: Partial<TuitionCharge> }[] = [];

    const groups = (account.groups ?? []).map((id) => new Types.ObjectId(String(id)));
    if (groups.length) {
      const held = await this.sessions
        .find({
          platform,
          deleted: false,
          status: { $ne: ClassSessionStatus.CANCELLED },
          group: { $in: groups },
          course: { $ne: null },
          startsAt: { $gte: oldest, $lt: endOfCairoDay(monthDays(months[0]).last) },
        })
        .select('course group startsAt')
        .lean();
      const pairs = new Map<string, { course: string; group: string; month: string }>();
      for (const row of held) {
        const month = cairoMonth(row.startsAt);
        const key = `${row.course}:${row.group}:${month}`;
        if (!pairs.has(key)) pairs.set(key, { course: String(row.course), group: String(row.group), month });
      }
      const since = new Map<string, Date>();
      for (const group of new Set([...pairs.values()].map((row) => row.group))) {
        const date = (await this.groupMembershipLogService.since(platformId, group)).get(studentId);
        if (date) since.set(group, date);
      }
      for (const pair of pairs.values()) {
        const price = priceOf(pair.course, pair.group);
        if (!price || price.kind !== TuitionKind.MONTHLY) continue;
        if (price.createdAt && pair.month < cairoMonth(price.createdAt)) continue;
        const joined = since.get(pair.group);
        const joinedOn = midMonthJoin(joined ? cairoDay(joined) : null, pair.month);
        const doc = this.applyTerms(terms.get(`${studentId}:${pair.group}`), pair.month, {
          course: new Types.ObjectId(pair.course),
          group: new Types.ObjectId(pair.group),
          kind: TuitionKind.MONTHLY,
          month: pair.month,
          amountMinor: price.amountMinor,
          joinedOn,
          needsDecision: Boolean(joinedOn),
        });
        if (doc) inserts.push({ key: monthlyChargeKey(studentId, pair.course, pair.group, pair.month), doc });
      }
    }

    const sessionPriced = prices.some((row) => row.kind === TuitionKind.SESSION);
    if (sessionPriced) {
      const attended = await this.records
        .find({ platform, platformAccount: student, status: { $in: [AttendanceStatus.PRESENT, AttendanceStatus.LATE] }, createdAt: { $gte: oldest } })
        .select('session')
        .lean();
      const held = attended.length
        ? await this.sessions
            .find({ _id: { $in: attended.map((row) => row.session) }, platform, deleted: false, course: { $ne: null } })
            .select('course group startsAt')
            .lean()
        : [];
      for (const row of held) {
        const price = priceOf(String(row.course), row.group ? String(row.group) : null);
        if (!price || price.kind !== TuitionKind.SESSION) continue;
        if (price.createdAt && row.startsAt < price.createdAt) continue;
        const doc = this.applyTerms(row.group ? terms.get(`${studentId}:${row.group}`) : undefined, null, {
          course: row.course as Types.ObjectId,
          group: (row.group as Types.ObjectId) ?? null,
          kind: TuitionKind.SESSION,
          session: row._id as Types.ObjectId,
          month: cairoMonth(row.startsAt),
          amountMinor: price.amountMinor,
        });
        if (doc) inserts.push({ key: sessionChargeKey(studentId, String(row._id)), doc });
      }
    }

    await this.write(platform, currency, inserts.map((row) => ({ ...row, student })));
    await this.forSubscriptions(platformId, { student: studentId }, now);
  }
}
