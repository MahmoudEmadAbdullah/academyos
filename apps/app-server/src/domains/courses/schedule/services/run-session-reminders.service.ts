import { Injectable, Logger } from '@nestjs/common';
import { NotifyService } from 'src/domains/notifications/notify/notify.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SESSION_REMIND_BEFORE_MIN, SESSION_REMIND_MAX_RECIPIENTS } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { FindEntitledAccountsService } from '../../access/services';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { ClassSessionStatus, CourseAccess, PlatformAccountStatus } from '@academyos/enums';

export const SCHEDULE_PAGE_PATH = '/account/schedule';

@Injectable()
export class RunSessionRemindersService {
  private readonly logger = new Logger(RunSessionRemindersService.name);

  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly notifyService: NotifyService,
  ) {}

  async execute(now = new Date()): Promise<number> {
    const until = new Date(now.getTime() + SESSION_REMIND_BEFORE_MIN * 60_000);
    let sent = 0;

    for (;;) {
      const session = await this.model.findOneAndUpdate(
        { remind: true, remindedAt: null, deleted: false, status: { $ne: ClassSessionStatus.CANCELLED }, startsAt: { $gt: now, $lte: until } },
        { $set: { remindedAt: now } },
        { new: true },
      );
      if (!session) break;
      sent += await this.remind(session).catch((error: Error) => {
        this.logger.warn(`session reminder failed · ${String(session._id)} · ${error.message}`);
        return 0;
      });
    }
    return sent;
  }

  private async remind(session: ClassSessionDocument): Promise<number> {
    const recipients = await this.audience(session);
    this.notifyService.studentSessionSoon(session.platform, { _id: session._id as Types.ObjectId, title: session.title }, recipients);
    for (const platformAccount of recipients) {
      await this.sendStudentNoticeService.execute({
        platform: session.platform,
        platformAccount,
        copy: (locale) => {
          const en = locale === 'en';
          const time = new Intl.DateTimeFormat(en ? 'en-GB' : 'ar-EG', {
            hour: 'numeric',
            minute: '2-digit',
            timeZone: 'Africa/Cairo',
          }).format(session.startsAt);
          return {
            subject: en ? `Your class starts at ${time}: ${session.title}` : `حصّتك تبدأ الساعة ${time}: ${session.title}`,
            title: session.title,
            lines: [
              en ? `Your class starts in about an hour, at ${time}.` : `تبدأ حصّتك بعد نحو ساعة، الساعة ${time}.`,
              session.place ? (en ? `Place: ${session.place}` : `المكان: ${session.place}`) : '',
              session.url ? (en ? 'You will find the class link in your schedule.' : 'ستجد رابط الحصّة في جدولك.') : '',
            ].filter(Boolean),
            action: { label: en ? 'Open my schedule' : 'افتح جدولي', path: SCHEDULE_PAGE_PATH },
          };
        },
      });
    }
    return recipients.length;
  }

  private async audience(session: ClassSessionDocument): Promise<Types.ObjectId[]> {
    const platform = session.platform;
    const filter: Record<string, unknown> = { platform, deleted: false, status: PlatformAccountStatus.ACTIVE };
    if (session.group) filter.groups = session.group;

    let allowed: Set<string> | null = null;
    if (session.course) {
      const course = await this.courseModel.findOne({ _id: session.course, platform }).select('access').lean();
      if (!course) return [];
      if (course.access === CourseAccess.PAID) {
        const entitled = await this.findEntitledAccountsService.execute(String(platform));
        allowed = new Set([...entitled.all, ...(entitled.byCourse.get(String(session.course)) ?? [])]);
        if (!allowed.size) return [];
      }
    }

    const accounts = await this.accountModel
      .find(filter)
      .select('_id')
      .limit(SESSION_REMIND_MAX_RECIPIENTS)
      .lean();
    return accounts
      .filter((row) => !allowed || allowed.has(String(row._id)))
      .map((row) => row._id as Types.ObjectId);
  }
}
