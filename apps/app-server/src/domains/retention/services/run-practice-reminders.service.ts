import { SupportedLocale } from 'src/shared/constants';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PRACTICE_REMIND_GAP_MS } from 'src/shared/constants';
import { FindPracticeReminderTargetsService } from 'src/domains/exams/practice/services';
import { PracticeReminder } from 'src/domains/exams/practice/utils/pick-practice.util';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services';
import { StudentNudge, StudentNudgeDocument } from '../schemas/student-nudge.schema';
import { FindStudentContactsService } from './find-student-contacts.service';
import { RetentionSettingsService } from './retention-settings.service';
import { PRACTICE_PAGE_PATH } from '@academyos/constants';
import { NudgeKind } from '@academyos/enums';

@Injectable()
export class RunPracticeRemindersService {
  private readonly logger = new Logger(RunPracticeRemindersService.name);

  constructor(
    @InjectModel(StudentNudge.name) private readonly nudgeModel: Model<StudentNudgeDocument>,
    private readonly retentionSettingsService: RetentionSettingsService,
    private readonly findPracticeReminderTargetsService: FindPracticeReminderTargetsService,
    private readonly findStudentContactsService: FindStudentContactsService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
  ) {}

  async execute(): Promise<number> {
    const platforms = await this.retentionSettingsService.practiceRemindPlatforms();
    let sent = 0;

    for (const platformId of platforms) {
      try {
        sent += await this.forPlatform(platformId);
      } catch (error) {
        this.logger.error(`practice reminders failed · ${platformId} · ${(error as Error).message}`);
      }
    }
    return sent;
  }

  async forPlatform(platformId: string): Promise<number> {
    const targets = await this.findPracticeReminderTargetsService.execute(platformId);
    if (!targets.length) return 0;

    const platform = new Types.ObjectId(platformId);
    const ids = targets.map((target) => target.platformAccount);

    const [contacts, already] = await Promise.all([
      this.findStudentContactsService.execute(platformId, ids),
      this.nudgeModel
        .find({
          platform,
          kind: NudgeKind.PRACTICE,
          platformAccount: { $in: ids.map((id) => new Types.ObjectId(id)) },
          createdAt: { $gt: new Date(Date.now() - PRACTICE_REMIND_GAP_MS) },
        })
        .select('platformAccount')
        .lean(),
    ]);
    const skip = new Set(already.map((row) => String(row.platformAccount)));

    let sent = 0;
    for (const target of targets) {
      const contact = contacts.get(target.platformAccount);
      if (!contact?.email || skip.has(target.platformAccount)) continue;

      await this.nudgeModel.create({
        platform,
        platformAccount: new Types.ObjectId(target.platformAccount),
        kind: NudgeKind.PRACTICE,
        order: null,
        by: null,
      });

      void this.sendStudentNoticeService.execute({
        platform,
        platformAccount: target.platformAccount,
        copy: (locale) => {
          const copy = practiceCopy(target.reminder, locale);
          return {
            subject: copy.title,
            title: copy.title,
            lines: [greeting(contact.name, locale), ...copy.lines],
            action: { label: locale === 'en' ? 'Start practice' : 'ابدأ التدريب', path: PRACTICE_PAGE_PATH },
          };
        },
      });
      sent += 1;
    }
    return sent;
  }
}

const daysLabel = (count: number): string =>
  count === 1 ? 'يوم واحد' : count === 2 ? 'يومين' : count <= 10 ? `${count} أيام` : `${count} يومًا`;

export function practiceCopy(reminder: PracticeReminder, locale: SupportedLocale = 'ar'): { title: string; lines: string[] } {
  if (locale === 'en') return practiceCopyEn(reminder);
  if (reminder.kind === 'comeback') {
    return {
      title: 'تدريبك اليومي بانتظارك',
      lines: [
        `لم تتدرّب منذ ${daysLabel(reminder.idleDays)}.`,
        'الأسئلة التي تحتاج إلى مراجعة جاهزة، ودقائق قليلة تكفي للعودة.',
      ],
    };
  }

  if (reminder.streak < 2) {
    return {
      title: 'تدريب اليوم بانتظارك',
      lines: ['بدأت التدريب أمس — أكمل تدريب اليوم لتبدأ سلسلتك.', 'دقائق قليلة تكفي.'],
    };
  }

  return {
    title: 'حافظ على سلسلة تدريبك اليوم',
    lines: [
      `تدرّبت ${daysLabel(reminder.streak)} متتالية، ولم تُكمل تدريب اليوم بعد.`,
      'دقائق قليلة تكفي للحفاظ على سلسلتك — تنتهي المهلة عند منتصف الليل.',
    ],
  };
}

export const greeting = (name: string | null | undefined, locale: SupportedLocale): string =>
  locale === 'en' ? (name ? `Hi ${name},` : 'Hi,') : name ? `مرحبًا ${name}،` : 'مرحبًا،';

const daysEn = (count: number): string => (count === 1 ? '1 day' : `${count} days`);

function practiceCopyEn(reminder: PracticeReminder): { title: string; lines: string[] } {
  if (reminder.kind === 'comeback') {
    return {
      title: 'Your daily practice is waiting',
      lines: [
        `You have not practiced for ${daysEn(reminder.idleDays)}.`,
        'The questions that need review are ready, and a few minutes are enough to get back on track.',
      ],
    };
  }
  if (reminder.streak < 2) {
    return {
      title: "Today's practice is waiting",
      lines: ["You started practicing yesterday — finish today's practice to start your streak.", 'A few minutes are enough.'],
    };
  }
  return {
    title: 'Keep your practice streak today',
    lines: [
      `You practiced ${daysEn(reminder.streak)} in a row, and you have not finished today's practice yet.`,
      'A few minutes are enough to keep your streak — the day ends at midnight.',
    ],
  };
}
