import { SupportedLocale } from 'src/shared/constants';
import { greeting } from './run-practice-reminders.service';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NUDGE_COOLDOWN_MS } from 'src/shared/constants';
import { Order, OrderDocument } from 'src/domains/commerce/orders/schemas/order.schema';
import { Course, CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { StudentNudge, StudentNudgeDocument } from '../schemas/student-nudge.schema';
import { FindAtRiskStudentsService, RiskRow } from './find-at-risk-students.service';
import { FindStudentContactsService } from './find-student-contacts.service';
import { ORDER_PAGE_PATH } from '@academyos/constants';
import { NudgeKind, OrderStatus, RiskReason } from '@academyos/enums';

export interface NudgeOutcome {
  sent: number;
  noEmail: number;
  recent: number;
}

@Injectable()
export class SendStudentNudgesService {
  constructor(
    @InjectModel(StudentNudge.name) private readonly nudgeModel: Model<StudentNudgeDocument>,
    @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly findStudentContactsService: FindStudentContactsService,
    private readonly findAtRiskStudentsService: FindAtRiskStudentsService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async inactive(platformId: string, platformAccounts: string[], by: string | null): Promise<NudgeOutcome> {
    const platform = new Types.ObjectId(platformId);
    const risks = await this.findAtRiskStudentsService.forAccounts(platformId, platformAccounts);
    const contacts = await this.findStudentContactsService.execute(platformId, [...risks.keys()]);
    const recent = await this.recentlyNudged(platform, NudgeKind.INACTIVE, [...contacts.keys()]);

    const outcome: NudgeOutcome = { sent: 0, noEmail: 0, recent: 0 };
    for (const [account, contact] of contacts) {
      if (recent.has(account)) outcome.recent += 1;
      else if (!contact.email) outcome.noEmail += 1;
      else {
        await this.record(platform, account, NudgeKind.INACTIVE, null, by);
        const risk = risks.get(account)!;
        void this.sendStudentNoticeService.execute({
          platform,
          platformAccount: account,
          copy: (locale) => {
            const copy = followUpCopy(risk, locale);
            return { subject: copy.title, title: copy.title, lines: [greeting(contact.name, locale), ...copy.lines], action: copy.action };
          },
        });
        outcome.sent += 1;
      }
    }
    return outcome;
  }

  async checkout(platformId: string, orderIds: string[], by: string | null): Promise<NudgeOutcome> {
    const platform = new Types.ObjectId(platformId);
    const valid = [...new Set(orderIds)].filter((id) => Types.ObjectId.isValid(id));

    const orders = valid.length
      ? await this.orderModel
          .find({ _id: { $in: valid.map((id) => new Types.ObjectId(id)) }, platform, status: OrderStatus.PENDING })
          .select('code platformAccount snapshot expiresAt')
          .lean()
      : [];

    const accounts = orders.map((order) => String(order.platformAccount));
    const [contacts, recent, slugs] = await Promise.all([
      this.findStudentContactsService.execute(platformId, accounts),
      this.recentlyNudged(platform, NudgeKind.CHECKOUT, accounts),
      this.slugsOf(platform, orders.map((order) => order.snapshot.course).filter((id): id is Types.ObjectId => Boolean(id))),
    ]);

    const outcome: NudgeOutcome = { sent: 0, noEmail: 0, recent: 0 };
    const done = new Set<string>();

    for (const order of orders) {
      const account = String(order.platformAccount);
      const contact = contacts.get(account);
      if (!contact || done.has(account)) continue;
      done.add(account);

      if (recent.has(account)) outcome.recent += 1;
      else if (!contact.email) outcome.noEmail += 1;
      else {
        const open = order.expiresAt.getTime() > Date.now();
        const slug = order.snapshot.course ? slugs.get(String(order.snapshot.course)) : null;

        await this.record(platform, account, NudgeKind.CHECKOUT, order._id, by);
        void this.sendStudentNoticeService.execute({
          platform,
          platformAccount: account,
          copy: (locale) => {
            const action = open
              ? { label: locale === 'en' ? 'Complete the order' : 'إتمام الطلب', path: `${ORDER_PAGE_PATH}/${order.code}` }
              : { label: locale === 'en' ? 'View the course' : 'عرض الكورس', path: slug ? `/courses/${slug}` : '/courses' };
            return locale === 'en'
              ? {
                  subject: 'Your order is waiting to be completed',
                  title: 'Your order is waiting to be completed',
                  lines: [
                    greeting(contact.name, locale),
                    `You started buying “${order.snapshot.title}” but the payment was not completed.`,
                    open ? `You can complete your order ${order.code} from the link below.` : 'The order has expired, and you can create a new one at any time.',
                  ],
                  action,
                }
              : {
                  subject: 'طلبك في انتظار الإتمام',
                  title: 'طلبك في انتظار الإتمام',
                  lines: [
                    greeting(contact.name, locale),
                    `بدأت شراء «${order.snapshot.title}» ولم تكتمل عملية الدفع.`,
                    open ? `يمكنك إتمام طلبك ${order.code} من الرابط التالي.` : 'انتهت مدّة الطلب، ويمكنك إنشاء طلب جديد في أي وقت.',
                  ],
                  action,
                };
          },
        });
        outcome.sent += 1;
      }
    }
    return outcome;
  }

  private async record(
    platform: Types.ObjectId,
    account: string,
    kind: NudgeKind,
    order: Types.ObjectId | null,
    by: string | null,
  ): Promise<void> {
    await this.nudgeModel.create({
      platform,
      platformAccount: new Types.ObjectId(account),
      kind,
      order,
      by: by ? new Types.ObjectId(by) : null,
    });
  }

  private async recentlyNudged(platform: Types.ObjectId, kind: NudgeKind, accounts: string[]): Promise<Set<string>> {
    if (!accounts.length) return new Set();
    const rows = await this.nudgeModel
      .find({
        platform,
        kind,
        platformAccount: { $in: accounts.map((id) => new Types.ObjectId(id)) },
        createdAt: { $gt: new Date(Date.now() - NUDGE_COOLDOWN_MS) },
      })
      .select('platformAccount')
      .lean();
    return new Set(rows.map((row) => String(row.platformAccount)));
  }

  private async slugsOf(platform: Types.ObjectId, courses: Types.ObjectId[]): Promise<Map<string, string>> {
    if (!courses.length) return new Map();
    const rows = await this.courseModel.find({ _id: { $in: courses }, platform, deleted: false }).select('slug').lean();
    return new Map(rows.map((row): [string, string] => [String(row._id), row.slug]));
  }
}

const daysText = (days: number): string =>
  days <= 0 ? 'اليوم' : days === 1 ? 'غدًا' : days === 2 ? 'بعد يومين' : days <= 10 ? `بعد ${days} أيام` : `بعد ${days} يومًا`;

function followUpCopy(
  risk: RiskRow,
  locale: SupportedLocale = 'ar',
): { title: string; lines: string[]; action: { label: string; path: string } } {
  if (locale === 'en') return followUpCopyEn(risk);
  const ending = risk.reasons.includes(RiskReason.EXPIRING) && risk.daysLeft !== null ? daysText(risk.daysLeft) : null;

  if (risk.reasons.includes(RiskReason.INACTIVE)) {
    return {
      title: 'دروسك في انتظارك',
      lines: [
        'لاحظنا أنك لم تتابع دروسك منذ فترة. خطوة صغيرة اليوم تُبقيك على المسار.',
        ending ? `ينتهي اشتراكك ${ending} — استفد من المدّة المتبقية.` : 'يمكنك المتابعة من حيث توقّفت في أي وقت.',
      ],
      action: { label: 'متابعة التعلّم', path: '/account' },
    };
  }

  if (risk.reasons.includes(RiskReason.NEVER_STARTED)) {
    return {
      title: 'ابدأ أول درس اليوم',
      lines: [
        'لديك وصول إلى دروسك ولم تبدأ بعد. أول درس هو أصعب خطوة — وبعده يصبح الطريق أسهل.',
        ...(ending ? [`ينتهي اشتراكك ${ending}.`] : []),
      ],
      action: { label: 'ابدأ الآن', path: '/account' },
    };
  }

  return {
    title: 'اشتراكك ينتهي قريبًا',
    lines: [`ينتهي اشتراكك ${ending ?? 'قريبًا'}.`, 'يمكنك التجديد للاستمرار في دروسك دون انقطاع.'],
    action: { label: 'عرض الكورسات', path: '/courses' },
  };
}

const daysTextEn = (days: number): string =>
  days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;

function followUpCopyEn(risk: RiskRow): { title: string; lines: string[]; action: { label: string; path: string } } {
  const ending = risk.reasons.includes(RiskReason.EXPIRING) && risk.daysLeft !== null ? daysTextEn(risk.daysLeft) : null;

  if (risk.reasons.includes(RiskReason.INACTIVE)) {
    return {
      title: 'Your lessons are waiting',
      lines: [
        'We noticed you have not continued your lessons for a while. A small step today keeps you on track.',
        ending ? `Your subscription ends ${ending} — make the most of the remaining time.` : 'You can continue where you left off at any time.',
      ],
      action: { label: 'Continue learning', path: '/account' },
    };
  }

  if (risk.reasons.includes(RiskReason.NEVER_STARTED)) {
    return {
      title: 'Start your first lesson today',
      lines: [
        'You have access to your lessons and have not started yet. The first lesson is the hardest step — after it the way gets easier.',
        ...(ending ? [`Your subscription ends ${ending}.`] : []),
      ],
      action: { label: 'Start now', path: '/account' },
    };
  }

  return {
    title: 'Your subscription ends soon',
    lines: [`Your subscription ends ${ending ?? 'soon'}.`, 'You can renew to keep learning without interruption.'],
    action: { label: 'View courses', path: '/courses' },
  };
}
