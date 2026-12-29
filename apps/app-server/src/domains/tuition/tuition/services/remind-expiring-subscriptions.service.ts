import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Entitlement, EntitlementDocument } from 'src/domains/courses/access/schemas/entitlement.schema';
import { Course, CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services/send-student-notice.service';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { STUDENT_RENEWAL_REMINDER_DAYS } from 'src/shared/constants';
import { cairoDay, endOfCairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { EntitlementScope, EntitlementSource } from '@academyos/enums';

const DAY_MS = 86_400_000;
const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

@Injectable()
export class RemindExpiringSubscriptionsService {
  private readonly logger = new Logger(RemindExpiringSubscriptionsService.name);

  constructor(
    @InjectModel(Entitlement.name) private readonly entitlements: Model<EntitlementDocument>,
    @InjectModel(Course.name) private readonly courses: Model<CourseDocument>,
    private readonly notifyService: NotifyService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async execute(now = new Date()): Promise<number> {
    const today = cairoDay(now);
    let sent = 0;
    for (const days of STUDENT_RENEWAL_REMINDER_DAYS) {
      const day = addDays(today, days);
      const rows = await this.entitlements
        .find({ source: EntitlementSource.PURCHASE, revokedAt: null, platformAccount: { $ne: null }, endsAt: { $gt: startOfCairoDay(day), $lte: endOfCairoDay(day) } })
        .lean();
      for (const row of rows) {
        try {
          if (await this.renewed(row)) continue;
          const title = await this.titleOf(row);
          this.notifyService.studentSubscriptionExpiring(row.platform, row.platformAccount!, row._id, title, days);
          await this.sendStudentNoticeService.execute({
            platform: row.platform,
            platformAccount: row.platformAccount!,
            copy: (locale) =>
              locale === 'en'
                ? {
                    subject: `Your subscription ends ${days === 1 ? 'tomorrow' : `in ${days} days`}`,
                    title: 'Your subscription ends soon',
                    lines: [`Your access to “${title}” ends ${days === 1 ? 'tomorrow' : `in ${days} days`}.`, 'Renew now to keep watching without interruption.'],
                    action: { label: 'Renew subscription', path: '/account' },
                  }
                : {
                    subject: `اشتراكك ينتهي ${days === 1 ? 'غدًا' : `خلال ${days} أيام`}`,
                    title: 'اشتراكك يوشك على الانتهاء',
                    lines: [`ينتهي وصولك إلى «${title}» ${days === 1 ? 'غدًا' : `خلال ${days} أيام`}.`, 'جدّد الآن لتواصل المشاهدة دون انقطاع.'],
                    action: { label: 'تجديد الاشتراك', path: '/account' },
                  },
          });
          sent += 1;
        } catch (error) {
          this.logger.warn(`renewal reminder · ${String(row._id)} · ${String(error)}`);
        }
      }
    }
    return sent;
  }

  private async renewed(row: Entitlement & { _id: unknown }): Promise<boolean> {
    const courses = row.scope === EntitlementScope.COURSE ? [row.course] : row.courses;
    const covers = row.scope === EntitlementScope.ALL ? [{ scope: EntitlementScope.ALL }] : [{ scope: EntitlementScope.ALL }, { course: { $in: courses } }, { courses: { $in: courses } }];
    const later = await this.entitlements.exists({
      _id: { $ne: row._id },
      platform: row.platform,
      platformAccount: row.platformAccount,
      revokedAt: null,
      $and: [{ $or: covers }, { $or: [{ endsAt: null }, { endsAt: { $gt: row.endsAt } }] }],
    });
    return Boolean(later);
  }

  private async titleOf(row: Entitlement): Promise<string> {
    if (row.scope === EntitlementScope.ALL) return 'جميع الكورسات';
    const ids = (row.scope === EntitlementScope.COURSE ? [row.course] : row.courses).filter(Boolean) as Types.ObjectId[];
    const docs = await this.courses.find({ _id: { $in: ids } }).select('title').lean();
    return docs.map((doc) => doc.title).join(' + ') || '—';
  }
}
