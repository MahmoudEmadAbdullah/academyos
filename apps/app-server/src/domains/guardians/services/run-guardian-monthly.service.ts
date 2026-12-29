import { canSeeResult } from 'src/domains/exams/exams/utils/result-visibility.util';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SupportedLocale } from 'src/shared/constants';
import { cairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { ExamAttempt, ExamAttemptDocument } from 'src/domains/exams/attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from 'src/domains/exams/exams/schemas/exam.schema';
import { PracticeSession, PracticeSessionDocument } from 'src/domains/exams/practice/schemas/practice-session.schema';
import { monthlyCopy, monthlyTemplateParams, previousMonth } from '../utils/guardian-copy.util';
import { GuardianSettingsService } from './guardian-settings.service';
import { SendGuardianMessageService } from './send-guardian-message.service';
import { AttemptStatus, ExamResultPolicy, GuardianMessageKind } from '@academyos/enums';

@Injectable()
export class RunGuardianMonthlyService {
  private readonly logger = new Logger(RunGuardianMonthlyService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name) private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(PracticeSession.name) private readonly practiceModel: Model<PracticeSessionDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly guardianSettingsService: GuardianSettingsService,
    private readonly sendGuardianMessageService: SendGuardianMessageService,
  ) {}

  async execute(now = new Date()): Promise<number> {
    const today = cairoDay(now);
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: '2-digit', hourCycle: 'h23' }).format(now));
    if (!today.endsWith('-01') || hour < 10) return 0;

    const month = previousMonth(today);
    const from = startOfCairoDay(`${month}-01`);
    const to = startOfCairoDay(today);
    const platforms = await this.guardianSettingsService.platformsWith('monthly');
    let sent = 0;

    for (const platform of platforms) {
      const info = await this.guardianSettingsService.platformInfo(platform);
      const accounts = await this.accountModel
        .find({ platform, deleted: false, 'guardian.consentAt': { $ne: null }, 'guardian.optOutAt': null })
        .select('guardian displayName account')
        .populate<{ account: { fullname?: string } | null }>({ path: 'account', select: 'fullname' });
      if (!accounts.length) continue;

      const released = await this.examModel
        .find({
          platform,
          deleted: false,
          $or: [{ resultsReleasedAt: { $gte: from, $lt: to } }, { resultPolicy: ExamResultPolicy.IMMEDIATE, closesAt: { $gte: from, $lt: to } }],
        })
        .select('status closesAt resultPolicy resultsReleasedAt releaseAt')
        .lean();
      const examOf = new Map(released.map((row) => [String(row._id), row]));
      const reportAt = new Date();
      const ids = accounts.map((account) => account._id);
      const [attempts, practice] = await Promise.all([
        this.attemptModel
          .find({ exam: { $in: released.map((row) => row._id) }, platformAccount: { $in: ids }, status: AttemptStatus.GRADED })
          .select('exam platformAccount status score maxScore')
          .lean()
          .then((rows) => rows.filter((row) => examOf.has(String(row.exam)) && canSeeResult(examOf.get(String(row.exam))!, row, reportAt))),
        this.practiceModel.aggregate<{ _id: Types.ObjectId; days: number }>([
          { $match: { platform, platformAccount: { $in: ids }, day: { $regex: `^${month}-` }, completedAt: { $ne: null } } },
          { $group: { _id: '$platformAccount', days: { $sum: 1 } } },
        ]),
      ]);
      const daysOf = new Map(practice.map((row) => [String(row._id), row.days]));
      const label = (locale: SupportedLocale) =>
        new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', { month: 'long', year: 'numeric', timeZone: 'Africa/Cairo' }).format(from);

      for (const account of accounts) {
        const mine = attempts.filter((row) => String(row.platformAccount) === String(account._id) && row.maxScore > 0);
        const base = {
          student: account.displayName || account.account?.fullname || '—',
          platform: info.name,
          contact: info.contact,
          exams: mine.length,
          average: mine.length ? mine.reduce((sum, row) => sum + row.score / row.maxScore, 0) / mine.length : null,
          practiceDays: daysOf.get(String(account._id)) ?? 0,
        };
        try {
          const status = await this.sendGuardianMessageService.execute({
            platform,
            account,
            kind: GuardianMessageKind.MONTHLY,
            dedupeKey: `monthly:${month}:${String(account._id)}`,
            locale: info.locale,
            copy: (locale) => monthlyCopy({ ...base, month: label(locale) }, locale),
            templateParams: monthlyTemplateParams({ ...base, month: label(info.locale) }, info.locale),
          });
          if (status) sent += 1;
        } catch (error) {
          this.logger.warn(`guardian monthly not sent · ${String(account._id)} · ${(error as Error).message}`);
        }
      }
    }
    return sent;
  }

}
