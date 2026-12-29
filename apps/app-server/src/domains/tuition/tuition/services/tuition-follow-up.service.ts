import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GuardianSettingsService } from 'src/domains/guardians/services/guardian-settings.service';
import { guardianSecret, signGuardianToken } from 'src/domains/guardians/utils/guardian-token.util';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services/send-student-notice.service';
import { GUARDIAN_OPT_OUT_ROUTE, SupportedLocale, TUITION_REMIND } from 'src/shared/constants';
import { TuitionCharge, TuitionChargeDocument } from '../schemas/tuition-charge.schema';
import { TuitionReminder, TuitionReminderDocument } from '../schemas/tuition-reminder.schema';
import { cairoMonth, isMonth } from '../utils/tuition.util';
import { OpenCharge, tuitionFlag, tuitionReminderCopy, whatsappNumber } from '../utils/tuition-reminder.util';
import { EnsureTuitionChargesService } from './ensure-tuition-charges.service';
import { REST_API_PREFIX } from '@academyos/constants';
import { TuitionFlagState, TuitionKind, TuitionReminderChannel } from '@academyos/enums';

export type TuitionFlag = NonNullable<ReturnType<typeof tuitionFlag>>;

export interface UnpaidItem {
  charge: string;
  course: { _id: string; name: string } | null;
  group: { _id: string; name: string } | null;
  kind: TuitionKind;
  amountMinor: number;
  paidMinor: number;
  remainingMinor: number;
  decision: boolean;
}

export interface UnpaidRow {
  student: string;
  name: string;
  code: string | null;
  phone: string | null;
  guardianName: string | null;
  guardianReachable: boolean;
  hasEmail: boolean;
  hasWhatsapp: boolean;
  state: TuitionFlagState;
  dueMinor: number;
  arrearsMinor: number;
  items: UnpaidItem[];
  lastEmailAt: Date | null;
  lastWhatsappAt: Date | null;
}

export type ReminderSkip = 'no_guardian' | 'opted_out' | 'no_email' | 'no_whatsapp' | 'cooldown' | 'nothing_due';

const REMAINING = { $subtract: [{ $subtract: ['$amountMinor', '$discountMinor'] }, '$paidMinor'] };
const OPEN = { $or: [{ needsDecision: true }, { $expr: { $gt: [REMAINING, 0] } }] };
const remaining = (row: Pick<TuitionCharge, 'amountMinor' | 'discountMinor' | 'paidMinor'>) => row.amountMinor - row.discountMinor - row.paidMinor;
type Ref = { _id: unknown; title?: string; name?: string } | null | undefined;
const ref = (value: unknown, label: 'title' | 'name') => {
  const row = value as Ref;
  return row?._id ? { _id: String(row._id), name: (label === 'title' ? row.title : row.name) ?? '—' } : null;
};

@Injectable()
export class TuitionFollowUpService {
  constructor(
    @InjectModel(TuitionCharge.name) private readonly charges: Model<TuitionChargeDocument>,
    @InjectModel(TuitionReminder.name) private readonly reminders: Model<TuitionReminderDocument>,
    @InjectModel(PlatformAccount.name) private readonly accounts: Model<PlatformAccountDocument>,
    private readonly ensureTuitionChargesService: EnsureTuitionChargesService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly guardianSettingsService: GuardianSettingsService,
  ) {}

  private async ensure(platformId: string, currency: string | null, month: string) {
    if (!currency) return;
    const recent = EnsureTuitionChargesService.recentMonths();
    await this.ensureTuitionChargesService.forMonths(platformId, currency, recent.includes(month) ? recent : [month]);
  }

  async flags(platformId: string, currency: string | null, courseId: string, studentIds: string[], month: string): Promise<Map<string, TuitionFlag>> {
    if (!studentIds.length || !Types.ObjectId.isValid(courseId)) return new Map();
    await this.ensure(platformId, currency, month);
    const rows = await this.charges
      .find({
        platform: new Types.ObjectId(platformId),
        course: new Types.ObjectId(courseId),
        student: { $in: studentIds.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id)) },
        month: { $lte: month },
        ...OPEN,
      })
      .select('student amountMinor discountMinor paidMinor needsDecision month')
      .lean();
    const byStudent = new Map<string, OpenCharge[]>();
    for (const row of rows) {
      const list = byStudent.get(String(row.student)) ?? [];
      list.push(row);
      byStudent.set(String(row.student), list);
    }
    const out = new Map<string, TuitionFlag>();
    for (const [student, list] of byStudent) {
      const flag = tuitionFlag(list);
      if (flag) out.set(student, flag);
    }
    return out;
  }

  async unpaidTotals(platformId: string, month = cairoMonth(new Date())): Promise<{ students: number; dueMinor: number }> {
    const [row] = await this.charges.aggregate<{ students: number; due: number }>([
      { $match: { platform: new Types.ObjectId(platformId), month, needsDecision: { $ne: true }, $expr: { $gt: [REMAINING, 0] } } },
      { $group: { _id: '$student', due: { $sum: REMAINING } } },
      { $group: { _id: null, students: { $sum: 1 }, due: { $sum: '$due' } } },
    ]);
    return { students: row?.students ?? 0, dueMinor: row?.due ?? 0 };
  }

  async unpaid(platformId: string, currency: string | null, filter: { month?: string | null; course?: string | null; group?: string | null }) {
    const month = filter.month && isMonth(filter.month) ? filter.month : cairoMonth(new Date());
    await this.ensure(platformId, currency, month);
    const platform = new Types.ObjectId(platformId);
    const scope: Record<string, unknown> = { platform, month };
    if (filter.course && Types.ObjectId.isValid(filter.course)) scope.course = new Types.ObjectId(filter.course);
    if (filter.group && Types.ObjectId.isValid(filter.group)) scope.group = new Types.ObjectId(filter.group);

    const [open, totals] = await Promise.all([
      this.charges.find({ ...scope, ...OPEN }).populate('course', 'title').populate('group', 'name').lean(),
      this.charges.aggregate<{ _id: null; expected: number; collected: number; charges: number }>([
        { $match: { ...scope, needsDecision: { $ne: true } } },
        { $group: { _id: null, expected: { $sum: { $subtract: ['$amountMinor', '$discountMinor'] } }, collected: { $sum: '$paidMinor' }, charges: { $sum: 1 } } },
      ]),
    ]);
    const studentIds = [...new Set(open.map((row) => String(row.student)))].map((id) => new Types.ObjectId(id));
    const [accounts, arrears, sent] = await Promise.all([
      this.accounts.find({ _id: { $in: studentIds }, platform }).select('displayName studentCode phone guardian account').populate('account', 'fullname').lean(),
      this.charges.aggregate<{ _id: Types.ObjectId; arrears: number }>([
        { $match: { platform, student: { $in: studentIds }, month: { $lt: month }, needsDecision: { $ne: true }, $expr: { $gt: [REMAINING, 0] } } },
        { $group: { _id: '$student', arrears: { $sum: REMAINING } } },
      ]),
      this.reminders.aggregate<{ _id: { student: Types.ObjectId; channel: TuitionReminderChannel }; at: Date }>([
        { $match: { platform, month, student: { $in: studentIds } } },
        { $group: { _id: { student: '$student', channel: '$channel' }, at: { $max: '$createdAt' } } },
      ]),
    ]);
    const accountOf = new Map(accounts.map((row) => [String(row._id), row]));
    const arrearsOf = new Map(arrears.map((row) => [String(row._id), row.arrears]));
    const lastOf = new Map(sent.map((row) => [`${row._id.student}:${row._id.channel}`, row.at]));

    const grouped = new Map<string, typeof open>();
    for (const row of open) grouped.set(String(row.student), [...(grouped.get(String(row.student)) ?? []), row]);

    const rows: UnpaidRow[] = [];
    for (const [student, list] of grouped) {
      const account = accountOf.get(student);
      const flag = tuitionFlag(list);
      if (!account || !flag) continue;
      const guardian = account.guardian;
      const reachable = Boolean(guardian?.consentAt && !guardian.optOutAt);
      rows.push({
        student,
        name: account.displayName || (account.account as unknown as { fullname?: string } | null)?.fullname || '—',
        code: account.studentCode ?? null,
        phone: account.phone ?? null,
        guardianName: guardian?.name ?? null,
        guardianReachable: reachable,
        hasEmail: reachable && Boolean(guardian?.email),
        hasWhatsapp: reachable && Boolean(whatsappNumber(guardian?.phone)),
        state: flag.state,
        dueMinor: flag.dueMinor,
        arrearsMinor: arrearsOf.get(student) ?? 0,
        items: list.map((row) => ({
          charge: String(row._id),
          course: ref(row.course, 'title') ?? (row.label ? { _id: String(row.subscription ?? row._id), name: row.label } : null),
          group: ref(row.group, 'name'),
          kind: row.kind,
          amountMinor: row.amountMinor - row.discountMinor,
          paidMinor: row.paidMinor,
          remainingMinor: row.needsDecision ? 0 : Math.max(0, remaining(row)),
          decision: Boolean(row.needsDecision),
        })),
        lastEmailAt: lastOf.get(`${student}:${TuitionReminderChannel.EMAIL}`) ?? null,
        lastWhatsappAt: lastOf.get(`${student}:${TuitionReminderChannel.WHATSAPP}`) ?? null,
      });
    }
    rows.sort((a, b) => b.dueMinor + b.arrearsMinor - (a.dueMinor + a.arrearsMinor) || a.name.localeCompare(b.name, 'ar'));

    const byCourse = new Map<string, { course: { _id: string; name: string }; students: Set<string>; dueMinor: number }>();
    for (const row of open) {
      const course = ref(row.course, 'title');
      if (!course) continue;
      const entry = byCourse.get(course._id) ?? { course, students: new Set<string>(), dueMinor: 0 };
      entry.students.add(String(row.student));
      if (!row.needsDecision) entry.dueMinor += Math.max(0, remaining(row));
      byCourse.set(course._id, entry);
    }
    const total = totals[0];
    return {
      month,
      rows,
      summary: {
        students: rows.length,
        dueMinor: rows.reduce((sum, row) => sum + row.dueMinor, 0),
        decisions: rows.filter((row) => row.items.some((item) => item.decision)).length,
        expectedMinor: total?.expected ?? 0,
        collectedMinor: total?.collected ?? 0,
      },
      courses: [...byCourse.values()]
        .map((row) => ({ course: row.course, students: row.students.size, dueMinor: row.dueMinor }))
        .sort((a, b) => b.dueMinor - a.dueMinor),
    };
  }

  async remind(platformId: string, userId: string, currency: string | null, input: { students: string[]; month?: string | null; channel: TuitionReminderChannel }) {
    const month = input.month && isMonth(input.month) ? input.month : cairoMonth(new Date());
    const ids = [...new Set(input.students)].filter((id) => Types.ObjectId.isValid(id));
    if (!ids.length) throw new BadRequestException('يُرجى اختيار طالب واحد على الأقل');
    if (ids.length > TUITION_REMIND.bulkMax) throw new BadRequestException('عدد الطلاب أكبر من المسموح في المرّة الواحدة');
    if (input.channel === TuitionReminderChannel.WHATSAPP && ids.length > 1) throw new BadRequestException('تذكير واتساب لطالب واحد في كل مرّة');

    const platform = new Types.ObjectId(platformId);
    const list = await this.unpaid(platformId, currency, { month });
    const rowOf = new Map(list.rows.map((row) => [row.student, row]));
    const accounts = await this.accounts.find({ _id: { $in: ids.map((id) => new Types.ObjectId(id)) }, platform }).select('guardian').lean();
    const guardianOf = new Map(accounts.map((row) => [String(row._id), row.guardian]));
    const info = await this.guardianSettingsService.platformInfo(platform);
    const since = new Date(Date.now() - TUITION_REMIND.emailGapMs);
    const recent = new Set(
      (
        await this.reminders
          .find({ platform, month, channel: TuitionReminderChannel.EMAIL, student: { $in: ids.map((id) => new Types.ObjectId(id)) }, createdAt: { $gte: since } })
          .select('student')
          .lean()
      ).map((row) => String(row.student)),
    );

    const results: { student: string; status: 'sent' | 'skipped'; reason: ReminderSkip | null; whatsappUrl: string | null }[] = [];
    for (const student of ids) {
      const row = rowOf.get(student);
      const guardian = guardianOf.get(student);
      const skip = (reason: ReminderSkip) => results.push({ student, status: 'skipped', reason, whatsappUrl: null });
      if (!row || row.dueMinor + row.arrearsMinor <= 0) {
        skip('nothing_due');
        continue;
      }
      if (!guardian?.consentAt) {
        skip('no_guardian');
        continue;
      }
      if (guardian.optOutAt) {
        skip('opted_out');
        continue;
      }
      const copy = (locale: SupportedLocale) => tuitionReminderCopy(this.copyInput(row, info, currency, locale, month), locale);

      if (input.channel === TuitionReminderChannel.EMAIL) {
        if (!guardian.email) {
          skip('no_email');
          continue;
        }
        if (recent.has(student)) {
          skip('cooldown');
          continue;
        }
        const optOut = `${(process.env.PUBLIC_API_ORIGIN || 'http://localhost:4000').replace(/\/$/, '')}/${REST_API_PREFIX}/${GUARDIAN_OPT_OUT_ROUTE}?t=${signGuardianToken(student, guardianSecret())}`;
        await this.sendStudentNoticeService.toEmail({
          platform,
          email: guardian.email,
          copy: (locale) => {
            const text = copy(locale);
            const stop = locale === 'ar' ? `لإيقاف هذه الرسائل: ${optOut}` : `To stop these messages: ${optOut}`;
            return { subject: text.subject, title: text.title, lines: [...text.lines, stop], action: null };
          },
        });
        await this.log(platform, student, month, input.channel, row, userId);
        results.push({ student, status: 'sent', reason: null, whatsappUrl: null });
        continue;
      }

      const number = whatsappNumber(guardian.phone);
      if (!number) {
        skip('no_whatsapp');
        continue;
      }
      const text = copy(info.locale);
      const message = [text.title, '', ...text.lines].join('\n');
      await this.log(platform, student, month, input.channel, row, userId);
      results.push({ student, status: 'sent', reason: null, whatsappUrl: `https://wa.me/${number}?text=${encodeURIComponent(message)}` });
    }
    return { month, results };
  }

  private log(platform: Types.ObjectId, student: string, month: string, channel: TuitionReminderChannel, row: UnpaidRow, userId: string) {
    return this.reminders.create({ platform, student: new Types.ObjectId(student), month, channel, dueMinor: row.dueMinor + row.arrearsMinor, sentBy: new Types.ObjectId(userId) });
  }

  private copyInput(row: UnpaidRow, info: { name: string; contact: string }, currency: string | null, locale: SupportedLocale, month: string) {
    const tag = locale === 'ar' ? 'ar-EG' : 'en-US';
    const money = (minor: number) =>
      currency ? new Intl.NumberFormat(tag, { style: 'currency', currency, maximumFractionDigits: 2 }).format(minor / 100) : new Intl.NumberFormat(tag).format(minor / 100);
    const monthName = new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-15T12:00:00Z`));
    const items = row.items
      .filter((item) => item.remainingMinor > 0)
      .map((item) => `${item.course?.name ?? '—'}${item.group ? ` (${item.group.name})` : ''} — ${monthName}: ${money(item.remainingMinor)}`);
    if (row.arrearsMinor > 0) items.push(`${locale === 'ar' ? 'متأخّرات الشهور السابقة' : 'Earlier months'}: ${money(row.arrearsMinor)}`);
    return { student: row.name, platform: info.name, contact: info.contact, items, total: money(row.dueMinor + row.arrearsMinor) };
  }
}
