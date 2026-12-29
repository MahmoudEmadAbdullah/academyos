import { HttpException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GUARDIAN_OPT_OUT_ROUTE, GUARDIAN_TEMPLATE_DEFAULTS, SupportedLocale } from 'src/shared/constants';
import { PlatformEntitlementsService } from 'src/domains/billing/entitlements/services';
import { SendStudentNoticeService } from 'src/domains/notifications/notices/services/send-student-notice.service';
import { WhatsAppCloudService, WhatsAppSender } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GuardianMessage, GuardianMessageDocument } from '../schemas/guardian-message.schema';
import { GuardianCopy } from '../utils/guardian-copy.util';
import { guardianSecret, signGuardianToken } from '../utils/guardian-token.util';
import { FindPlatformWhatsappService } from './find-platform-whatsapp.service';
import { REST_API_PREFIX } from '@academyos/constants';
import { GuardianChannel, GuardianMessageKind, GuardianMessageStatus } from '@academyos/enums';

export interface GuardianSend {
  platform: Types.ObjectId;
  account: Pick<PlatformAccountDocument, '_id' | 'guardian'>;
  kind: GuardianMessageKind;
  dedupeKey: string;
  locale: SupportedLocale;
  copy: (locale: SupportedLocale) => GuardianCopy;
  templateParams: string[];
}

@Injectable()
export class SendGuardianMessageService {
  private readonly logger = new Logger(SendGuardianMessageService.name);

  constructor(
    @InjectModel(GuardianMessage.name) private readonly messageModel: Model<GuardianMessageDocument>,
    private readonly whatsAppCloudService: WhatsAppCloudService,
    private readonly sendStudentNoticeService: SendStudentNoticeService,
    private readonly platformEntitlementsService: PlatformEntitlementsService,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
  ) {}

  async execute(input: GuardianSend): Promise<GuardianMessageStatus | null> {
    const guardian = input.account.guardian;
    if (!guardian?.consentAt || guardian.optOutAt || (!guardian.phone && !guardian.email)) return null;

    let row: GuardianMessageDocument;
    try {
      row = await this.messageModel.create({
        platform: input.platform,
        platformAccount: input.account._id,
        kind: input.kind,
        dedupeKey: input.dedupeKey,
      });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return null;
      throw error;
    }

    const done = async (status: GuardianMessageStatus, set: Partial<GuardianMessage> = {}) => {
      await this.messageModel.updateOne({ _id: row._id }, { $set: { status, statusAt: new Date(), ...set } });
      return status;
    };

    if (guardian.phone) {
      const own = await this.findPlatformWhatsappService.sender(input.platform, input.kind, input.locale);
      let failure: string | null = null;

      const attempt = async (name: string, sender?: WhatsAppSender): Promise<string | null> => {
        try {
          const sent = await this.whatsAppCloudService.sendTemplate(
            { to: guardian.phone!.replace(/^\+/, ''), name, language: input.locale, params: input.templateParams },
            sender,
          );
          return sent.id;
        } catch (error) {
          failure = (error as Error).message;
          this.logger.warn(`guardian whatsapp failed · ${input.dedupeKey} · ${failure}`);
          return null;
        }
      };

      const providerId =
        (own && (await attempt(GUARDIAN_TEMPLATE_DEFAULTS[input.kind], own))) ||
        (this.whatsAppCloudService.configured() &&
          (await this.quota(input.platform)) &&
          (await attempt(process.env[`WHATSAPP_TEMPLATE_${input.kind.toUpperCase()}`] || GUARDIAN_TEMPLATE_DEFAULTS[input.kind])));

      if (providerId) return done(GuardianMessageStatus.SENT, { channel: GuardianChannel.WHATSAPP, providerId });
      if (failure !== null && !guardian.email) {
        return done(GuardianMessageStatus.FAILED, { channel: GuardianChannel.WHATSAPP, error: String(failure).slice(0, 300) });
      }
    }

    if (guardian.email) {
      const optOut = `${(process.env.PUBLIC_API_ORIGIN || 'http://localhost:4000').replace(/\/$/, '')}/${REST_API_PREFIX}/${GUARDIAN_OPT_OUT_ROUTE}?t=${signGuardianToken(String(input.account._id), guardianSecret())}`;
      await this.sendStudentNoticeService.toEmail({
        platform: input.platform,
        email: guardian.email,
        copy: (locale) => {
          const copy = input.copy(locale);
          const stop = locale === 'ar' ? `لإيقاف هذه الرسائل: ${optOut}` : `To stop these messages: ${optOut}`;
          return { subject: copy.subject, title: copy.title, lines: [...copy.lines, stop], action: null };
        },
      });
      return done(GuardianMessageStatus.SENT, { channel: GuardianChannel.EMAIL });
    }

    return done(GuardianMessageStatus.SKIPPED);
  }

  private async quota(platform: Types.ObjectId): Promise<boolean> {
    try {
      await this.platformEntitlementsService.consumeQuota({ _id: platform }, 'guardian_whatsapp', 1);
      return true;
    } catch (error) {
      if (error instanceof HttpException) return false;
      throw error;
    }
  }
}
