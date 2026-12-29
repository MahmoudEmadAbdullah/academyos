import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { GUARDIAN_OPT_OUT_WORDS } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GuardianMessage, GuardianMessageDocument } from '../schemas/guardian-message.schema';
import { guardianSecret, isOptOutReply, verifyGuardianToken } from '../utils/guardian-token.util';
import { optOutScope } from '../utils/whatsapp-connection.util';
import { FindPlatformWhatsappService } from './find-platform-whatsapp.service';
import { GuardianMessageStatus } from '@academyos/enums';

const STATUS_OF: Record<string, GuardianMessageStatus> = {
  sent: GuardianMessageStatus.SENT,
  delivered: GuardianMessageStatus.DELIVERED,
  read: GuardianMessageStatus.READ,
  failed: GuardianMessageStatus.FAILED,
};

interface WhatsAppPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        metadata?: { phone_number_id?: string };
        statuses?: Array<{ id?: string; status?: string; errors?: Array<{ title?: string }> }>;
        messages?: Array<{ from?: string; type?: string; text?: { body?: string } }>;
      };
    }>;
  }>;
}

@Injectable()
export class GuardianOptOutService {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectModel(GuardianMessage.name) private readonly messageModel: Model<GuardianMessageDocument>,
    private readonly findPlatformWhatsappService: FindPlatformWhatsappService,
    private readonly whatsAppCloudService: WhatsAppCloudService,
  ) {}

  async byToken(token: string): Promise<boolean> {
    const accountId = verifyGuardianToken(token, guardianSecret());
    if (!accountId) return false;
    await this.accountModel.updateOne(
      { _id: new Types.ObjectId(accountId), guardian: { $ne: null }, 'guardian.optOutAt': null },
      { $set: { 'guardian.optOutAt': new Date() } },
    );
    return true;
  }

  async applyWhatsApp(payload: WhatsAppPayload): Promise<void> {
    const now = new Date();
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        for (const status of change.value?.statuses ?? []) {
          const next = STATUS_OF[status.status ?? ''];
          if (!status.id || !next) continue;
          const before = next === GuardianMessageStatus.FAILED ? [GuardianMessageStatus.SENT, GuardianMessageStatus.DELIVERED] : order(next);
          await this.messageModel.updateOne(
            { providerId: status.id, status: { $in: before } },
            { $set: { status: next, statusAt: now, ...(status.errors?.[0]?.title ? { error: status.errors[0].title.slice(0, 300) } : {}) } },
          );
        }
        for (const message of change.value?.messages ?? []) {
          if (message.type !== 'text' || !message.from || !isOptOutReply(message.text?.body ?? '', GUARDIAN_OPT_OUT_WORDS)) continue;
          const phoneNumberId = change.value?.metadata?.phone_number_id;
          const connection = phoneNumberId ? await this.findPlatformWhatsappService.byPhoneNumberId(phoneNumberId) : null;
          const scope = optOutScope(connection?.platform ?? null, Boolean(phoneNumberId && this.whatsAppCloudService.isOwnNumber(phoneNumberId)));
          if (!scope) continue;
          await this.accountModel.updateMany(
            { ...(scope.platform ? { platform: scope.platform } : {}), 'guardian.phone': `+${message.from}`, 'guardian.optOutAt': null },
            { $set: { 'guardian.optOutAt': now } },
          );
        }
      }
    }
  }
}

function order(next: GuardianMessageStatus): GuardianMessageStatus[] {
  const chain = [GuardianMessageStatus.SENT, GuardianMessageStatus.DELIVERED, GuardianMessageStatus.READ];
  return chain.slice(0, chain.indexOf(next));
}
