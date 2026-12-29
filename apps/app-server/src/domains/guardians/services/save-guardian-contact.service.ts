import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { GUARDIAN_NAME_MAX } from 'src/shared/constants';
import { PhoneHelperService } from 'src/shared/helpers/services';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { GuardianConsentBy, GuardianRelation } from '@academyos/enums';

export interface GuardianContactInput {
  name?: string | null;
  relation?: GuardianRelation | null;
  phone?: string | null;
  email?: string | null;
  consent?: boolean;
}

@Injectable()
export class SaveGuardianContactService {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly phoneHelperService: PhoneHelperService,
  ) {}

  async find(platformId: string, accountId: string): Promise<PlatformAccountDocument['guardian']> {
    if (!Types.ObjectId.isValid(accountId)) return null;
    const account = await this.accountModel
      .findOne({ _id: new Types.ObjectId(accountId), platform: new Types.ObjectId(platformId), deleted: false })
      .select('guardian')
      .lean();
    return account?.guardian ?? null;
  }

  async execute(platformId: string, accountId: string, input: GuardianContactInput, by: GuardianConsentBy): Promise<PlatformAccountDocument['guardian']> {
    const account = Types.ObjectId.isValid(accountId)
      ? await this.accountModel.findOne({ _id: new Types.ObjectId(accountId), platform: new Types.ObjectId(platformId), deleted: false })
      : null;
    if (!account) throw new NotFoundException('الطالب غير موجود');

    const name = input.name?.trim().slice(0, GUARDIAN_NAME_MAX) || null;
    const phone = input.phone?.trim() ? this.phoneHelperService.normalize(input.phone, 'EG').e164 : null;
    const email = input.email?.trim().toLowerCase() || null;
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadRequestException('البريد الإلكتروني لولي الأمر غير صالح');

    if (!phone && !email) {
      account.guardian = null;
    } else {
      const previous = account.guardian;
      const same = Boolean(previous?.consentAt && !previous.optOutAt && previous.phone === phone && previous.email === email);
      if (!input.consent && !same) throw new BadRequestException('يُرجى تأكيد موافقة ولي الأمر على استلام الرسائل');
      const relation = input.relation === undefined ? (account.guardian?.relation ?? null) : input.relation && Object.values(GuardianRelation).includes(input.relation) ? input.relation : null;
      account.guardian =
        same && !input.consent
          ? { ...previous!, name, relation }
          : { name, relation, phone, email, consentAt: new Date(), consentBy: by, optOutAt: null };
    }
    account.markModified('guardian');
    await account.save();
    return account.guardian;
  }
}
