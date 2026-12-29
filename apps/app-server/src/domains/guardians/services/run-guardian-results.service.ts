import { canSeeResult } from 'src/domains/exams/exams/utils/result-visibility.util';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GUARDIAN_RESULTS_WINDOW_DAYS } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { ExamAttempt, ExamAttemptDocument } from 'src/domains/exams/attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from 'src/domains/exams/exams/schemas/exam.schema';
import { GuardianMessage, GuardianMessageDocument } from '../schemas/guardian-message.schema';
import { resultCopy, resultTemplateParams } from '../utils/guardian-copy.util';
import { GuardianSettingsService } from './guardian-settings.service';
import { SendGuardianMessageService } from './send-guardian-message.service';
import { AttemptStatus, GuardianMessageKind } from '@academyos/enums';

@Injectable()
export class RunGuardianResultsService {
  private readonly logger = new Logger(RunGuardianResultsService.name);

  constructor(
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamAttempt.name) private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectModel(GuardianMessage.name) private readonly messageModel: Model<GuardianMessageDocument>,
    private readonly guardianSettingsService: GuardianSettingsService,
    private readonly sendGuardianMessageService: SendGuardianMessageService,
  ) {}

  async execute(now = new Date()): Promise<number> {
    const platforms = await this.guardianSettingsService.platformsWith('examResults');
    if (!platforms.length) return 0;

    const exams = await this.examModel
      .find({ platform: { $in: platforms }, deleted: false, resultsReleasedAt: { $gte: new Date(now.getTime() - GUARDIAN_RESULTS_WINDOW_DAYS * 86_400_000) } })
      .select('platform title status closesAt resultPolicy resultsReleasedAt releaseAt')
      .lean();
    let sent = 0;

    for (const exam of exams) {
      const attempts = (await this.attemptModel.find({ exam: exam._id, status: AttemptStatus.GRADED }).select('platformAccount status score maxScore').lean()).filter(
        (attempt) => canSeeResult(exam, attempt, now),
      );
      if (!attempts.length) continue;

      const keyOf = (account: Types.ObjectId) => `result:${String(exam._id)}:${String(account)}`;
      const done = new Set(
        (await this.messageModel.find({ dedupeKey: { $in: attempts.map((row) => keyOf(row.platformAccount)) } }).select('dedupeKey').lean()).map((row) => row.dedupeKey),
      );
      const waiting = attempts.filter((row) => !done.has(keyOf(row.platformAccount)));
      if (!waiting.length) continue;

      const accounts = await this.accountModel
        .find({ _id: { $in: waiting.map((row) => row.platformAccount) }, platform: exam.platform, deleted: false, 'guardian.consentAt': { $ne: null }, 'guardian.optOutAt': null })
        .select('guardian displayName account locale')
        .populate<{ account: { fullname?: string } | null }>({ path: 'account', select: 'fullname' });
      const platform = await this.guardianSettingsService.platformInfo(exam.platform);

      for (const account of accounts) {
        const attempt = waiting.find((row) => String(row.platformAccount) === String(account._id))!;
        const data = {
          student: account.displayName || account.account?.fullname || '—',
          exam: exam.title,
          platform: platform.name,
          contact: platform.contact,
          score: attempt.score,
          maxScore: attempt.maxScore,
        };
        try {
          const status = await this.sendGuardianMessageService.execute({
            platform: exam.platform,
            account,
            kind: GuardianMessageKind.EXAM_RESULT,
            dedupeKey: keyOf(account._id as Types.ObjectId),
            locale: platform.locale,
            copy: (locale) => resultCopy(data, locale),
            templateParams: resultTemplateParams(data, platform.locale),
          });
          if (status) sent += 1;
        } catch (error) {
          this.logger.warn(`guardian result not sent · exam ${String(exam._id)} · ${(error as Error).message}`);
        }
      }
    }
    return sent;
  }

}
