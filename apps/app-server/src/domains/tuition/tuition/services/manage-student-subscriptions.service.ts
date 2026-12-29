import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { FindStudentGroupService } from 'src/domains/courses/access/services/find-student-group.service';
import { SetGroupMembershipService } from 'src/domains/courses/access/services/set-group-membership.service';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services/find-platform-course.service';
import { TUITION_LIMITS } from 'src/shared/constants';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { cairoDay, isDay } from 'src/shared/utils/cairo-day.util';
import { StudentSubscription, StudentSubscriptionDocument } from '../schemas/student-subscription.schema';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { freezeError, installmentsError, monthsBetween, percentOff } from '../utils/subscription.util';
import { cairoMonth } from '../utils/tuition.util';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';
import { SyncSubscriptionAccessService } from './sync-subscription-access.service';
import { SUBSCRIPTION_LIMITS } from '@academyos/constants';
import { EntitlementScope, StudentSubscriptionBilling } from '@academyos/enums';

export interface CreateSubscriptionInput {
  students: string[];
  billing: StudentSubscriptionBilling;
  title?: string | null;
  courses?: string[] | null;
  allCourses?: boolean | null;
  group?: string | null;
  priceMinor?: number | null;
  discountPercent?: number | null;
  discountReason?: string | null;
  installments?: { dueOn: string; amountMinor: number }[] | null;
  startsOn?: string | null;
  endsOn?: string | null;
  note?: string | null;
}

export interface UpdateSubscriptionInput {
  title?: string | null;
  priceMinor?: number | null;
  discountPercent?: number | null;
  discountReason?: string | null;
  endsOn?: string | null;
  note?: string | null;
}

export const FREEZE_WAIVER = 'تجميد الاشتراك';
const CANCEL_WAIVER = 'إلغاء الاشتراك';
const DAY_MS = 86_400_000;

const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
const clean = (value: string | null | undefined, max: number) => (value ?? '').trim().slice(0, max);

@Injectable()
export class ManageStudentSubscriptionsService {
  constructor(
    @InjectModel(StudentSubscription.name) private readonly model: Model<StudentSubscriptionDocument>,
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly setGroupMembershipService: SetGroupMembershipService,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    private readonly syncService: SyncSubscriptionAccessService,
  ) {}

  async find(platformId: string, id: string): Promise<StudentSubscriptionDocument> {
    const row = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId) }) : null;
    if (!row) throw new NotFoundException('الاشتراك غير موجود');
    return row;
  }

  async create(platformId: string, userId: string, currency: string, input: CreateSubscriptionInput, now = new Date()): Promise<StudentSubscriptionDocument[]> {
    const platform = new Types.ObjectId(platformId);
    const students = [...new Set((input.students ?? []).map(String))];
    if (!students.length || students.length > SUBSCRIPTION_LIMITS.students) throw new BadRequestException('يُرجى اختيار الطلاب');
    const accounts = await Promise.all(students.map((id) => this.findPlatformAccountService.byId(platformId, id)));
    if (accounts.some((row) => !row)) throw new NotFoundException('الطالب غير موجود');
    if (!Object.values(StudentSubscriptionBilling).includes(input.billing)) throw new BadRequestException('يُرجى اختيار طريقة الدفع');

    const today = cairoDay(now);
    const startsOn = input.startsOn ?? today;
    if (!isDay(startsOn)) throw new BadRequestException('تاريخ البداية غير صالح');
    if (startsOn > addDays(today, SUBSCRIPTION_LIMITS.startAheadDays)) throw new BadRequestException('تاريخ البداية بعيد جدًّا');
    if (startsOn < addDays(today, -31 * SUBSCRIPTION_LIMITS.backfillMonths)) throw new BadRequestException('تاريخ البداية قديم جدًّا');

    const percent = Math.round(input.discountPercent ?? 0);
    if (!(percent >= 0 && percent <= SUBSCRIPTION_LIMITS.maxPercent)) throw new BadRequestException('نسبة الخصم غير صالحة');
    const discountReason = clean(input.discountReason, SUBSCRIPTION_LIMITS.reason) || null;
    if (percent > 0 && !discountReason) throw new BadRequestException('يُرجى كتابة سبب الخصم');
    const note = clean(input.note, SUBSCRIPTION_LIMITS.reason) || null;

    let fields: Partial<StudentSubscription>;
    if (input.billing === StudentSubscriptionBilling.GROUP) {
      if (!input.group) throw new BadRequestException('يُرجى اختيار المجموعة');
      const group = await this.findStudentGroupService.execute(platformId, input.group);
      fields = { group: group._id as Types.ObjectId, title: clean(input.title, SUBSCRIPTION_LIMITS.title) || group.name, priceMinor: 0, scope: EntitlementScope.COURSES };
    } else {
      fields = await this.customFields(platformId, input, startsOn);
      if (input.billing === StudentSubscriptionBilling.FREE && !note) throw new BadRequestException('يُرجى كتابة سبب الاشتراك المجاني');
    }

    const created: StudentSubscriptionDocument[] = [];
    for (const student of students) {
      if (fields.group) {
        const existing = await this.model.findOne({ platform, student: new Types.ObjectId(student), group: fields.group, billing: StudentSubscriptionBilling.GROUP, cancelledAt: null });
        if (existing) {
          created.push(existing);
          continue;
        }
      }
      created.push(
        await this.model.create({
          ...fields,
          platform,
          student: new Types.ObjectId(student),
          billing: input.billing,
          currency,
          discountPercent: percent,
          discountReason: percent ? discountReason : null,
          startsOn,
          note,
          createdBy: new Types.ObjectId(userId),
        }),
      );
    }

    if (fields.group) {
      await this.setGroupMembershipService.execute(platformId, String(fields.group), students, true, { source: 'subscription', by: userId });
    }
    await this.ensureTuitionChargesService.forSubscriptions(platformId, { ids: created.map((row) => String(row._id)) }, now);
    for (const row of created) await this.syncService.subscription(platformId, String(row._id), now);

    noteAudit({
      account: students.length === 1 ? students[0] : null,
      subject: fields.title ?? null,
      context: students.length > 1 ? String(students.length) : null,
      reason: note ?? (percent ? discountReason : null),
      amountMinor: fields.priceMinor || null,
      currency,
    });
    return created;
  }

  private async customFields(platformId: string, input: CreateSubscriptionInput | (UpdateSubscriptionInput & { billing: StudentSubscriptionBilling; courses?: string[] | null; allCourses?: boolean | null; installments?: { dueOn: string; amountMinor: number }[] | null }), startsOn: string): Promise<Partial<StudentSubscription>> {
    const ids = [...new Set((input.courses ?? []).map(String))];
    if (!input.allCourses && !ids.length) throw new BadRequestException('يُرجى اختيار كورس واحد على الأقل');
    if (ids.length > SUBSCRIPTION_LIMITS.courses) throw new BadRequestException('عدد الكورسات أكبر من المسموح');
    const courses = input.allCourses ? [] : await Promise.all(ids.map((id) => this.findPlatformCourseService.execute(platformId, id)));
    const scope = input.allCourses ? EntitlementScope.ALL : courses.length === 1 ? EntitlementScope.COURSE : EntitlementScope.COURSES;

    const free = input.billing === StudentSubscriptionBilling.FREE;
    const price = free ? 0 : Math.round(input.priceMinor ?? 0);
    if (!free && !(price > 0 && price <= TUITION_LIMITS.maxPriceMinor)) throw new BadRequestException('يُرجى إدخال سعر صحيح');

    const endsOn = input.endsOn ?? null;
    if (endsOn !== null && (!isDay(endsOn) || endsOn < startsOn)) throw new BadRequestException('تاريخ النهاية يجب أن يكون بعد البداية');
    if (endsOn && endsOn > addDays(startsOn, SUBSCRIPTION_LIMITS.maxDays)) throw new BadRequestException('مدّة الاشتراك أطول من المسموح');
    if (input.billing === StudentSubscriptionBilling.ONCE && !endsOn) throw new BadRequestException('يُرجى تحديد تاريخ انتهاء الاشتراك');
    if (input.billing === StudentSubscriptionBilling.FOREVER && endsOn) throw new BadRequestException('الاشتراك الدائم بلا تاريخ انتهاء');

    const oneOff = input.billing === StudentSubscriptionBilling.ONCE || input.billing === StudentSubscriptionBilling.FOREVER;
    const installments = oneOff ? (input.installments ?? []).map((row) => ({ dueOn: String(row.dueOn), amountMinor: Math.round(row.amountMinor) })) : [];
    if (installments.length > SUBSCRIPTION_LIMITS.installments) throw new BadRequestException('عدد الدفعات أكبر من المسموح');
    if (installments.some((row) => !isDay(row.dueOn))) throw new BadRequestException('تاريخ الدفعة غير صالح');
    const broken = installmentsError(installments, price, startsOn, endsOn);
    if (broken === 'sum') throw new BadRequestException('مجموع الدفعات يجب أن يساوي سعر الاشتراك');
    if (broken) throw new BadRequestException('مواعيد الدفعات يجب أن تكون مرتّبة وداخل مدّة الاشتراك');

    const title =
      clean(input.title, SUBSCRIPTION_LIMITS.title) ||
      (input.allCourses ? 'جميع الكورسات' : courses.map((row) => row.title).join(' + ').slice(0, SUBSCRIPTION_LIMITS.title));
    return { title, scope, courses: courses.map((row) => row._id as Types.ObjectId), group: null, priceMinor: price, installments, endsOn };
  }

  async update(platformId: string, userId: string, id: string, input: UpdateSubscriptionInput, now = new Date()): Promise<StudentSubscriptionDocument> {
    const sub = await this.find(platformId, id);
    if (sub.cancelledAt) throw new BadRequestException('لا يمكن تعديل اشتراك ملغى');
    const changes: { field: string; before: string; after: string }[] = [];
    const set: Partial<StudentSubscription> = {};

    if (input.title !== undefined && input.title !== null) {
      const title = clean(input.title, SUBSCRIPTION_LIMITS.title);
      if (!title) throw new BadRequestException('يُرجى كتابة عنوان الاشتراك');
      set.title = title;
    }
    if (input.note !== undefined) set.note = clean(input.note, SUBSCRIPTION_LIMITS.reason) || null;
    if (input.discountPercent !== undefined && input.discountPercent !== null) {
      const percent = Math.round(input.discountPercent);
      if (!(percent >= 0 && percent <= SUBSCRIPTION_LIMITS.maxPercent)) throw new BadRequestException('نسبة الخصم غير صالحة');
      const reason = clean(input.discountReason, SUBSCRIPTION_LIMITS.reason) || null;
      if (percent > 0 && !reason) throw new BadRequestException('يُرجى كتابة سبب الخصم');
      if (percent !== sub.discountPercent) changes.push({ field: 'discountPercent', before: String(sub.discountPercent), after: String(percent) });
      set.discountPercent = percent;
      set.discountReason = percent ? reason : null;
    }
    if (input.priceMinor !== undefined && input.priceMinor !== null) {
      if (sub.billing !== StudentSubscriptionBilling.MONTHLY) throw new BadRequestException('يمكن تعديل السعر في الاشتراك الشهري فقط');
      const price = Math.round(input.priceMinor);
      if (!(price > 0 && price <= TUITION_LIMITS.maxPriceMinor)) throw new BadRequestException('يُرجى إدخال سعر صحيح');
      if (price !== sub.priceMinor) changes.push({ field: 'due', before: String(sub.priceMinor), after: String(price) });
      set.priceMinor = price;
    }
    if (input.endsOn !== undefined) {
      if (![StudentSubscriptionBilling.ONCE, StudentSubscriptionBilling.FREE, StudentSubscriptionBilling.MONTHLY].includes(sub.billing)) {
        throw new BadRequestException('لا يمكن تغيير تاريخ انتهاء هذا الاشتراك');
      }
      const endsOn = input.endsOn ?? null;
      if (sub.billing === StudentSubscriptionBilling.ONCE && !endsOn) throw new BadRequestException('يُرجى تحديد تاريخ انتهاء الاشتراك');
      if (endsOn !== null && (!isDay(endsOn) || endsOn < sub.startsOn)) throw new BadRequestException('تاريخ النهاية يجب أن يكون بعد البداية');
      if (endsOn && endsOn > addDays(sub.startsOn, SUBSCRIPTION_LIMITS.maxDays)) throw new BadRequestException('مدّة الاشتراك أطول من المسموح');
      if (endsOn !== sub.endsOn) changes.push({ field: 'endsOn', before: sub.endsOn ?? '—', after: endsOn ?? '—' });
      set.endsOn = endsOn;
    }

    const saved = (await this.model.findOneAndUpdate({ _id: sub._id, platform: sub.platform }, { $set: set }, { new: true }))!;
    if (set.priceMinor !== undefined || set.discountPercent !== undefined) await this.ensureTuitionChargesService.forSubscriptions(platformId, { ids: [id] }, now);
    await this.syncService.subscription(platformId, id, now);
    noteAudit({ account: String(sub.student), subject: saved.title, changes, reason: set.discountReason ?? null, currency: sub.currency });
    void userId;
    return saved;
  }

  async freeze(platformId: string, userId: string, id: string, input: { from: string; until: string; reason: string }, now = new Date()): Promise<StudentSubscriptionDocument> {
    const sub = await this.find(platformId, id);
    if (sub.cancelledAt) throw new BadRequestException('لا يمكن تجميد اشتراك ملغى');
    if (![StudentSubscriptionBilling.MONTHLY, StudentSubscriptionBilling.GROUP].includes(sub.billing)) {
      throw new BadRequestException('التجميد متاح للاشتراك الشهري واشتراك المجموعة');
    }
    const reason = clean(input.reason, SUBSCRIPTION_LIMITS.reason);
    if (!reason) throw new BadRequestException('يُرجى كتابة سبب التجميد');
    if (sub.freezes.length >= SUBSCRIPTION_LIMITS.freezes) throw new BadRequestException('تم الوصول إلى الحدّ الأقصى لمرّات التجميد');
    const error = freezeError(input, sub.freezes, now, SUBSCRIPTION_LIMITS.freezeMonths);
    if (error === 'past') throw new BadRequestException('لا يمكن تجميد شهر مضى');
    if (error === 'long') throw new BadRequestException(`أقصى مدّة للتجميد ${SUBSCRIPTION_LIMITS.freezeMonths} أشهر`);
    if (error === 'overlap') throw new BadRequestException('هذه الشهور مجمّدة بالفعل');
    if (error) throw new BadRequestException('شهور التجميد غير صالحة');

    const saved = (await this.model.findOneAndUpdate(
      { _id: sub._id, platform: sub.platform, cancelledAt: null },
      { $push: { freezes: { from: input.from, until: input.until, reason, by: new Types.ObjectId(userId), at: now } } },
      { new: true },
    ))!;
    await this.waive(sub, monthsBetween(input.from, input.until), FREEZE_WAIVER, userId, now);
    await this.syncService.subscription(platformId, id, now);
    noteAudit({ account: String(sub.student), subject: sub.title, context: `${input.from} — ${input.until}`, reason });
    return saved;
  }

  async unfreeze(platformId: string, userId: string, id: string, now = new Date()): Promise<StudentSubscriptionDocument> {
    const sub = await this.find(platformId, id);
    const month = cairoMonth(now);
    const freezes = sub.freezes.map((row) => ({ from: row.from, until: row.until, reason: row.reason, by: row.by, at: row.at }));
    const reopened: string[] = [];
    const kept = freezes.flatMap((row) => {
      if (row.until < month) return [row];
      reopened.push(...monthsBetween(row.from < month ? month : row.from, row.until));
      if (row.from < month) {
        const previous = monthsBetween(row.from, month).slice(-2)[0];
        return [{ ...row, until: previous }];
      }
      return [];
    });
    if (!reopened.length) throw new BadRequestException('لا يوجد تجميد حالي أو قادم');
    const saved = (await this.model.findOneAndUpdate({ _id: sub._id, platform: sub.platform }, { $set: { freezes: kept } }, { new: true }))!;

    const owned = this.ownChargesFilter(sub);
    const rows = await this.charges.find({ ...owned, month: { $in: reopened }, discountReason: FREEZE_WAIVER, paidMinor: 0 }).select('amountMinor').lean();
    for (const row of rows) {
      const discount = percentOff(row.amountMinor, sub.discountPercent);
      await this.charges.updateOne(
        { _id: row._id, paidMinor: 0 },
        { $set: { discountMinor: discount, discountReason: discount ? (sub.discountReason ?? 'خصم دائم في الاشتراك') : null, discountBy: new Types.ObjectId(userId), discountAt: now } },
      );
    }
    await this.syncService.subscription(platformId, id, now);
    noteAudit({ account: String(sub.student), subject: sub.title });
    return saved;
  }

  async cancel(platformId: string, userId: string, id: string, reason: string, now = new Date()): Promise<StudentSubscriptionDocument> {
    const why = clean(reason, SUBSCRIPTION_LIMITS.reason);
    if (!why) throw new BadRequestException('يُرجى كتابة سبب الإلغاء');
    const sub = await this.find(platformId, id);
    const saved = await this.model.findOneAndUpdate(
      { _id: sub._id, platform: sub.platform, cancelledAt: null },
      { $set: { cancelledAt: now, cancelReason: why, cancelledBy: new Types.ObjectId(userId) } },
      { new: true },
    );
    if (!saved) throw new BadRequestException('الاشتراك ملغى بالفعل');

    const month = cairoMonth(now);
    const today = cairoDay(now);
    const later = await this.charges
      .find({ ...this.ownChargesFilter(sub), $or: [{ dueOn: { $gt: today } }, { dueOn: null, month: { $gt: month } }] })
      .select('month')
      .lean();
    await this.waive(sub, [...new Set(later.map((row) => row.month).filter((value): value is string => Boolean(value)))], CANCEL_WAIVER, userId, now, today);
    if (sub.billing === StudentSubscriptionBilling.GROUP && sub.group) {
      await this.setGroupMembershipService.execute(platformId, String(sub.group), [String(sub.student)], false, { reason: 'subscription_cancelled' });
    }
    await this.syncService.subscription(platformId, id, now);
    noteAudit({ account: String(sub.student), subject: sub.title, reason: why });
    return saved;
  }

  async moveGroup(platformId: string, students: string[], from: string, to: string): Promise<void> {
    if (!Types.ObjectId.isValid(from) || !Types.ObjectId.isValid(to)) return;
    await this.model.updateMany(
      {
        platform: new Types.ObjectId(platformId),
        billing: StudentSubscriptionBilling.GROUP,
        cancelledAt: null,
        group: new Types.ObjectId(from),
        student: { $in: students.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id)) },
      },
      { $set: { group: new Types.ObjectId(to) } },
    );
  }

  async endForLeavers(platformId: string, students: string[], group: string, userId: string, now = new Date()): Promise<void> {
    if (!Types.ObjectId.isValid(group)) return;
    await this.model.updateMany(
      {
        platform: new Types.ObjectId(platformId),
        billing: StudentSubscriptionBilling.GROUP,
        cancelledAt: null,
        group: new Types.ObjectId(group),
        student: { $in: students.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id)) },
      },
      { $set: { cancelledAt: now, cancelReason: 'خرج من المجموعة', cancelledBy: new Types.ObjectId(userId) } },
    );
  }

  private ownChargesFilter(sub: StudentSubscriptionDocument) {
    return sub.billing === StudentSubscriptionBilling.GROUP
      ? { platform: sub.platform, student: sub.student, group: sub.group, subscription: null }
      : { platform: sub.platform, subscription: sub._id };
  }

  private async waive(sub: StudentSubscriptionDocument, months: string[], reason: string, userId: string, now: Date, afterDay?: string): Promise<void> {
    if (!months.length && !afterDay) return;
    const scope = afterDay ? { $or: [{ dueOn: { $gt: afterDay } }, { dueOn: null, month: { $in: months } }] } : { month: { $in: months } };
    await this.charges.updateMany(
      { ...this.ownChargesFilter(sub), ...scope, $expr: { $gt: [{ $subtract: [{ $subtract: ['$amountMinor', '$discountMinor'] }, '$paidMinor'] }, 0] } },
      [{ $set: { discountMinor: { $subtract: ['$amountMinor', '$paidMinor'] }, discountReason: reason, discountBy: new Types.ObjectId(userId), discountAt: now, needsDecision: false } }],
    );
  }
}
