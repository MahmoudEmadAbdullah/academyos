import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { Entitlement, EntitlementDocument } from 'src/domains/courses/access/schemas/entitlement.schema';
import { StudentGroup, StudentGroupDocument } from 'src/domains/courses/access/schemas/student-group.schema';
import { Course, CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { StudentSubscription, StudentSubscriptionDocument } from '../schemas/student-subscription.schema';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { isFrozen, isSettled, type SubscriptionLike, type SubscriptionStateKey, subscriptionAccess, subscriptionState } from '../utils/subscription.util';
import { cairoMonth, chargeRemaining, monthDays } from '../utils/tuition.util';
import { startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { TuitionSettingsService } from './tuition-settings.service';
import {
  EntitlementScope,
  EntitlementSource,
  StudentSubscriptionBilling,
  TuitionKind,
} from '@academyos/enums';

export type SubscriptionRowKind = 'custom' | 'group' | 'online' | 'grant';

export interface SubscriptionRow {
  id: string;
  kind: SubscriptionRowKind;
  billing: StudentSubscriptionBilling | null;
  student: string;
  studentName: string;
  studentCode: string | null;
  title: string;
  scope: EntitlementScope;
  courses: { _id: string; title: string; slug: string }[];
  group: { _id: string; name: string } | null;
  priceMinor: number;
  discountPercent: number;
  discountReason: string | null;
  installments: { dueOn: string; amountMinor: number }[];
  startsAt: Date;
  endsOn: string | null;
  accessUntil: Date | null;
  paidUntil: Date | null;
  state: SubscriptionStateKey;
  freezes: { from: string; until: string; reason: string }[];
  cancelledAt: Date | null;
  cancelReason: string | null;
  note: string | null;
  currency: string | null;
  dueMinor: number;
  charges: TuitionChargeDocument[];
  order: string | null;
  createdAt: Date | null;
}

const ONLINE_ENDED_DAYS = 60;
const PLATFORM_ROWS_MAX = 3000;
const DAY_MS = 86_400_000;

@Injectable()
export class FindStudentSubscriptionsService {
  constructor(
    @InjectModel(StudentSubscription.name) private readonly subscriptions: Model<StudentSubscriptionDocument>,
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(Entitlement.name) private readonly entitlements: Model<EntitlementDocument>,
    @InjectModel(Course.name) private readonly courses: Model<CourseDocument>,
    @InjectModel(StudentGroup.name) private readonly groups: Model<StudentGroupDocument>,
    @InjectModel(PlatformAccount.name) private readonly accounts: Model<PlatformAccountDocument>,
    private readonly settingsService: TuitionSettingsService,
  ) {}

  forStudent(platformId: string, studentId: string, now = new Date()): Promise<SubscriptionRow[]> {
    if (!Types.ObjectId.isValid(studentId)) return Promise.resolve([]);
    return this.build(platformId, { student: new Types.ObjectId(studentId) }, now, true);
  }

  forPlatform(platformId: string, now = new Date()): Promise<SubscriptionRow[]> {
    return this.build(platformId, {}, now, false);
  }

  private async build(platformId: string, filter: { student?: Types.ObjectId }, now: Date, withCharges: boolean): Promise<SubscriptionRow[]> {
    const platform = new Types.ObjectId(platformId);
    const since = new Date(now.getTime() - ONLINE_ENDED_DAYS * DAY_MS);
    const [subs, online, settings] = await Promise.all([
      this.subscriptions
        .find({ platform, ...filter, $or: [{ cancelledAt: null }, { cancelledAt: { $gte: since } }] })
        .sort({ createdAt: -1 })
        .limit(PLATFORM_ROWS_MAX)
        .lean(),
      this.entitlements
        .find({
          platform,
          ...(filter.student ? { platformAccount: filter.student } : { platformAccount: { $ne: null } }),
          source: { $in: [EntitlementSource.PURCHASE, EntitlementSource.GRANT] },
          revokedAt: null,
          $or: [{ endsAt: null }, { endsAt: { $gte: since } }],
          ...(filter.student ? {} : { endsAt: { $ne: null, $gte: since } }),
        })
        .sort({ createdAt: -1 })
        .limit(PLATFORM_ROWS_MAX)
        .lean(),
      this.settingsService.get(platformId),
    ]);

    const subIds = subs.filter((row) => row.billing !== StudentSubscriptionBilling.GROUP).map((row) => row._id);
    const groupSubs = subs.filter((row) => row.billing === StudentSubscriptionBilling.GROUP);
    const [ownCharges, groupCharges] = await Promise.all([
      subIds.length ? this.charges.find({ platform, subscription: { $in: subIds } }).sort({ createdAt: 1 }).populate('course', 'title').lean() : [],
      groupSubs.length
        ? this.charges
            .find({ platform, subscription: null, $or: groupSubs.map((row) => ({ student: row.student, group: row.group })) })
            .sort({ createdAt: 1 })
            .populate('course', 'title')
            .populate('group', 'name')
            .populate('session', 'startsAt')
            .lean()
        : [],
    ]);

    const courseIds = new Set<string>();
    const groupIds = new Set<string>();
    const studentIds = new Set<string>();
    for (const row of subs) {
      row.courses?.forEach((id) => courseIds.add(String(id)));
      if (row.group) groupIds.add(String(row.group));
      studentIds.add(String(row.student));
    }
    for (const row of online) {
      if (row.course) courseIds.add(String(row.course));
      row.courses?.forEach((id) => courseIds.add(String(id)));
      studentIds.add(String(row.platformAccount));
    }
    const ids = (set: Set<string>) => [...set].map((id) => new Types.ObjectId(id));
    const [courseDocs, groupDocs, accountDocs] = await Promise.all([
      courseIds.size ? this.courses.find({ _id: { $in: ids(courseIds) }, platform }).select('title slug').lean<{ _id: unknown; title: string; slug: string }[]>() : [],
      groupIds.size ? this.groups.find({ _id: { $in: ids(groupIds) }, platform }).select('name').lean<{ _id: unknown; name: string }[]>() : [],
      studentIds.size
        ? this.accounts
            .find({ _id: { $in: ids(studentIds) }, platform })
            .select('displayName studentCode account')
            .populate('account', 'fullname')
            .lean<{ _id: unknown; displayName?: string | null; studentCode?: string | null; account?: unknown }[]>()
        : [],
    ]);
    const course = new Map(courseDocs.map((row) => [String(row._id), { _id: String(row._id), title: row.title, slug: row.slug }] as const));
    const group = new Map(groupDocs.map((row) => [String(row._id), { _id: String(row._id), name: row.name }] as const));
    const who = new Map(
      accountDocs.map((row) => [
        String(row._id),
        { name: row.displayName || (row.account as { fullname?: string } | null)?.fullname || '—', code: row.studentCode ?? null },
      ] as const),
    );
    const courseList = (list: unknown[] | undefined) => (list ?? []).map((id) => course.get(String(id))).filter((row): row is NonNullable<typeof row> => Boolean(row));
    const base = (student: unknown) => ({ student: String(student), studentName: who.get(String(student))?.name ?? '—', studentCode: who.get(String(student))?.code ?? null });

    const rows: SubscriptionRow[] = [];
    for (const sub of subs) {
      const isGroup = sub.billing === StudentSubscriptionBilling.GROUP;
      const charges = (isGroup ? groupCharges.filter((row) => String(row.student) === String(sub.student) && String(row.group?._id ?? row.group) === String(sub.group)) : ownCharges.filter((row) => String(row.subscription) === String(sub._id))) as unknown as TuitionChargeDocument[];
      const due = charges.filter((row) => !row.needsDecision).reduce((sum, row) => sum + chargeRemaining(row), 0);
      let accessUntil: Date | null;
      let paidUntil: Date | null;
      let startsAt = new Date(`${sub.startsOn}T00:00:00+02:00`);
      let state: SubscriptionStateKey;
      if (isGroup) {
        ({ state, accessUntil } = this.groupState(sub, charges, settings.graceDays, now));
        paidUntil = null;
      } else {
        const window = subscriptionAccess(sub as unknown as SubscriptionLike, charges, settings.graceDays, now);
        ({ startsAt, endsAt: accessUntil, paidUntil } = window);
        state = subscriptionState(sub as unknown as SubscriptionLike, window, now);
      }
      rows.push({
        id: String(sub._id),
        kind: isGroup ? 'group' : 'custom',
        billing: sub.billing,
        ...base(sub.student),
        title: sub.title,
        scope: sub.scope,
        courses: courseList(sub.courses),
        group: sub.group ? (group.get(String(sub.group)) ?? null) : null,
        priceMinor: sub.priceMinor,
        discountPercent: sub.discountPercent ?? 0,
        discountReason: sub.discountReason ?? null,
        installments: sub.installments ?? [],
        startsAt,
        endsOn: sub.endsOn ?? null,
        accessUntil,
        paidUntil,
        state,
        freezes: (sub.freezes ?? []).map((row) => ({ from: row.from, until: row.until, reason: row.reason })),
        cancelledAt: sub.cancelledAt ?? null,
        cancelReason: sub.cancelReason ?? null,
        note: sub.note ?? null,
        currency: sub.currency,
        dueMinor: due,
        charges: withCharges ? charges : [],
        order: null,
        createdAt: (sub as unknown as { createdAt?: Date }).createdAt ?? null,
      });
    }

    for (const row of online) {
      const list = row.scope === EntitlementScope.COURSE ? courseList([row.course]) : courseList(row.courses);
      const state: SubscriptionStateKey = row.startsAt && row.startsAt > now ? 'scheduled' : row.endsAt && row.endsAt <= now ? 'ended' : 'active';
      rows.push({
        id: String(row._id),
        kind: row.source === EntitlementSource.PURCHASE ? 'online' : 'grant',
        billing: null,
        ...base(row.platformAccount),
        title: row.scope === EntitlementScope.ALL ? 'جميع الكورسات' : list.map((item) => item.title).join(' + ') || '—',
        scope: row.scope,
        courses: list,
        group: null,
        priceMinor: 0,
        discountPercent: 0,
        discountReason: null,
        installments: [],
        startsAt: row.startsAt ?? (row as unknown as { createdAt: Date }).createdAt,
        endsOn: null,
        accessUntil: row.endsAt ?? null,
        paidUntil: row.endsAt ?? null,
        state,
        freezes: [],
        cancelledAt: null,
        cancelReason: null,
        note: null,
        currency: null,
        dueMinor: 0,
        charges: [],
        order: row.order ? String(row.order) : null,
        createdAt: (row as unknown as { createdAt?: Date }).createdAt ?? null,
      });
    }
    return rows;
  }

  private groupState(sub: StudentSubscription, charges: TuitionChargeDocument[], graceDays: number, now: Date): { state: SubscriptionStateKey; accessUntil: Date | null } {
    if (sub.cancelledAt) return { state: 'cancelled', accessUntil: sub.cancelledAt };
    if (isFrozen(cairoMonth(now), sub.freezes ?? [])) return { state: 'frozen', accessUntil: null };
    const since = (row: TuitionChargeDocument) =>
      row.kind === TuitionKind.MONTHLY && row.month ? startOfCairoDay(monthDays(row.month).first) : ((row as unknown as { createdAt?: Date }).createdAt ?? now);
    const oldest = charges
      .filter((row) => !isSettled(row) && !row.needsDecision)
      .map(since)
      .sort((a, b) => a.getTime() - b.getTime())[0];
    if (!oldest) return { state: 'active', accessUntil: null };
    const until = new Date(oldest.getTime() + graceDays * DAY_MS);
    return { state: until <= now ? 'overdue' : 'active', accessUntil: until };
  }
}
