import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { Entitlement, EntitlementDocument } from 'src/domains/courses/access/schemas/entitlement.schema';
import { ClassSession, ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { StudentSubscription, StudentSubscriptionDocument } from '../schemas/student-subscription.schema';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionPrice, TuitionPriceDocument } from '../schemas/tuition-price.schema';
import { type AccessWindow, type SubscriptionLike, subscriptionAccess, tuitionAccess, widerWindow } from '../utils/subscription.util';
import { cairoMonth, monthDays } from '../utils/tuition.util';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';
import { TuitionSettingsService, type TuitionSettingsView } from './tuition-settings.service';
import {
  ClassSessionStatus,
  EntitlementScope,
  EntitlementSource,
  StudentSubscriptionBilling,
  TuitionKind,
} from '@academyos/enums';

const ACCESS_LOOKBACK_MONTHS = 6;

@Injectable()
export class SyncSubscriptionAccessService {
  private readonly logger = new Logger(SyncSubscriptionAccessService.name);

  constructor(
    @InjectModel(StudentSubscription.name) private readonly subscriptions: Model<StudentSubscriptionDocument>,
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionPrice.name) private readonly prices: Model<TuitionPriceDocument>,
    @InjectModel(Entitlement.name) private readonly entitlements: Model<EntitlementDocument>,
    @InjectModel(PlatformAccount.name) private readonly accounts: Model<PlatformAccountDocument>,
    @InjectModel(ClassSession.name) private readonly sessions: Model<ClassSessionDocument>,
    private readonly settingsService: TuitionSettingsService,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
  ) {}

  async windowOf(sub: StudentSubscriptionDocument | (StudentSubscription & { _id: unknown }), graceDays: number, now = new Date()): Promise<AccessWindow> {
    const rows = await this.charges.find({ platform: sub.platform, subscription: sub._id }).select('month dueOn amountMinor discountMinor paidMinor').lean();
    return subscriptionAccess(sub as unknown as SubscriptionLike, rows, graceDays, now);
  }

  async subscription(platformId: string, id: string, now = new Date()): Promise<void> {
    const sub = await this.subscriptions.findOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId) });
    if (!sub) return;
    if (sub.billing === StudentSubscriptionBilling.GROUP) {
      await this.forStudent(platformId, String(sub.student), now);
      return;
    }
    const { graceDays } = await this.settingsService.get(platformId);
    const window = await this.windowOf(sub, graceDays, now);
    const scope = sub.scope;
    const target = {
      scope,
      course: scope === EntitlementScope.COURSE ? (sub.courses[0] ?? null) : null,
      courses: scope === EntitlementScope.COURSES ? sub.courses : [],
      startsAt: window.startsAt,
      endsAt: window.endsAt,
      revokedAt: null,
    };
    if (sub.entitlement) {
      const updated = await this.entitlements.updateOne({ _id: sub.entitlement, platform: sub.platform }, { $set: target });
      if (updated.matchedCount) return;
    }
    const created = await this.entitlements.create({
      platform: sub.platform,
      platformAccount: sub.student,
      group: null,
      source: EntitlementSource.SUBSCRIPTION,
      subscription: sub._id,
      grantedBy: sub.createdBy ?? null,
      ...target,
    });
    await this.subscriptions.updateOne({ _id: sub._id }, { $set: { entitlement: created._id } });
  }

  async student(platformId: string, studentId: string, now = new Date()): Promise<void> {
    const custom = await this.subscriptions
      .find({ platform: new Types.ObjectId(platformId), student: new Types.ObjectId(studentId), billing: { $ne: StudentSubscriptionBilling.GROUP } })
      .select('_id')
      .lean();
    for (const row of custom) await this.subscription(platformId, String(row._id), now);
    await this.forStudent(platformId, studentId, now);
  }

  async forStudent(platformId: string, studentId: string, now = new Date(), preset?: TuitionSettingsView): Promise<void> {
    const platform = new Types.ObjectId(platformId);
    const student = new Types.ObjectId(studentId);
    const settings = preset ?? (await this.settingsService.get(platformId));
    if (!settings.linkAccess) {
      await this.entitlements.updateMany({ platform, platformAccount: student, source: EntitlementSource.TUITION, revokedAt: null }, { $set: { revokedAt: now } });
      return;
    }
    const account = await this.accounts.findOne({ _id: student, platform, deleted: false }).select('groups').lean();
    const groups = (account?.groups ?? []).map((id) => String(id));
    const windows = new Map<string, AccessWindow | null>();
    if (groups.length) {
      const oldest = this.lookbackStart(now);
      const [prices, held, terms] = await Promise.all([
        this.prices.find({ platform }).lean(),
        this.sessions
          .find({ platform, deleted: false, status: { $ne: ClassSessionStatus.CANCELLED }, group: { $in: groups.map((id) => new Types.ObjectId(id)) }, course: { $ne: null }, startsAt: { $gte: oldest } })
          .select('course group')
          .lean(),
        this.subscriptions.find({ platform, student, billing: StudentSubscriptionBilling.GROUP, cancelledAt: null }).select('group freezes').lean(),
      ]);
      const priceOf = (course: string, group: string) =>
        prices.find((row) => String(row.course) === course && String(row.group ?? '') === group) ?? prices.find((row) => String(row.course) === course && !row.group) ?? null;
      const pairs = new Map<string, { course: string; group: string; kind: TuitionKind }>();
      for (const row of held) {
        const price = priceOf(String(row.course), String(row.group));
        if (price) pairs.set(`${row.course}:${row.group}`, { course: String(row.course), group: String(row.group), kind: price.kind });
      }
      const charges = pairs.size
        ? await this.charges
            .find({ platform, student, subscription: null, course: { $in: [...new Set([...pairs.values()].map((row) => new Types.ObjectId(row.course)))] }, createdAt: { $gte: oldest } })
            .select('course group kind month amountMinor discountMinor paidMinor needsDecision createdAt')
            .lean()
        : [];
      for (const pair of pairs.values()) {
        const freezes = terms.find((row) => String(row.group) === pair.group)?.freezes ?? [];
        const rows = charges.filter((row) => String(row.course) === pair.course && String(row.group ?? '') === pair.group && row.kind === pair.kind);
        const window = tuitionAccess(pair.kind === TuitionKind.SESSION ? 'session' : 'monthly', rows, { graceDays: settings.graceDays, sessionAccess: settings.sessionAccess, freezes, now });
        windows.set(pair.course, widerWindow(windows.get(pair.course) ?? null, window));
      }
    }

    const existing = await this.entitlements.find({ platform, platformAccount: student, source: EntitlementSource.TUITION }).select('course revokedAt').lean();
    for (const [course, window] of windows) {
      if (!window) continue;
      await this.entitlements.updateOne(
        { platform, platformAccount: student, source: EntitlementSource.TUITION, course: new Types.ObjectId(course) },
        {
          $set: { startsAt: window.startsAt, endsAt: window.endsAt, revokedAt: null },
          $setOnInsert: { group: null, scope: EntitlementScope.COURSE, courses: [], subscription: null },
        },
        { upsert: true },
      );
    }
    const stale = existing.filter((row) => !row.revokedAt && !windows.get(String(row.course))).map((row) => row._id);
    if (stale.length) await this.entitlements.updateMany({ _id: { $in: stale } }, { $set: { revokedAt: now } });
  }

  async platform(platformId: string, currency: string | null, now = new Date()): Promise<number> {
    const platform = new Types.ObjectId(platformId);
    const settings = await this.settingsService.get(platformId);
    if (settings.linkAccess && currency) {
      const months = [cairoMonth(now)];
      await this.ensureTuitionChargesService.forMonths(platformId, currency, months, true).catch((error) => this.logger.warn(`ensure · ${String(error)}`));
    }
    const [members, holders] = await Promise.all([
      settings.linkAccess
        ? this.accounts.find({ platform, deleted: false, 'groups.0': { $exists: true } }).select('_id').lean()
        : Promise.resolve([] as { _id: unknown }[]),
      this.entitlements.distinct('platformAccount', { platform, source: EntitlementSource.TUITION, revokedAt: null }),
    ]);
    const ids = new Set([...members.map((row) => String(row._id)), ...holders.map(String)]);
    for (const id of ids) await this.forStudent(platformId, id, now, settings).catch((error) => this.logger.warn(`tuition access · ${id} · ${String(error)}`));
    return ids.size;
  }

  async refreeze(now = new Date()): Promise<number> {
    const month = cairoMonth(now);
    const previous = cairoMonth(new Date(startOfCairoDay(monthDays(month).first).getTime() - 86_400_000));
    const rows = await this.subscriptions
      .find({ cancelledAt: null, freezes: { $elemMatch: { from: { $lte: month }, until: { $gte: previous } } } })
      .select('platform _id')
      .lean();
    for (const row of rows) await this.subscription(String(row.platform), String(row._id), now).catch((error) => this.logger.warn(`refreeze · ${String(error)}`));
    return rows.length;
  }

  private lookbackStart(now: Date): Date {
    let month = cairoMonth(now);
    for (let index = 1; index < ACCESS_LOOKBACK_MONTHS; index += 1) month = cairoMonth(new Date(startOfCairoDay(monthDays(month).first).getTime() - 86_400_000));
    return startOfCairoDay(monthDays(month).first);
  }
}
