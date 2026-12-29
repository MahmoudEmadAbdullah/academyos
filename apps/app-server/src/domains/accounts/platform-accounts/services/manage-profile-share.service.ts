import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from '../schemas/platform-account.schema';
import { readProfileToken, signProfileToken, verifyProfileToken } from '../utils/profile-share.util';
import { PlatformAccountStatus } from '@academyos/enums';

export type ProfileShareAction = 'enable' | 'rotate' | 'disable';

const shareSecret = (): string => {
  const value = process.env.PROFILE_SHARE_SECRET || process.env.JWT_SECRET;
  if (!value) throw new Error('PROFILE_SHARE_SECRET / JWT_SECRET is not set');
  return value;
};

@Injectable()
export class ManageProfileShareService {
  constructor(@InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>) {}

  async state(platformId: string, accountId: string): Promise<{ enabled: boolean; token: string | null }> {
    const account = await this.find(platformId, accountId);
    const share = account.profileShare ?? { enabled: false, version: 0 };
    return { enabled: share.enabled, token: share.enabled ? signProfileToken(accountId, share.version, shareSecret()) : null };
  }

  async apply(platformId: string, accountId: string, action: ProfileShareAction): Promise<{ enabled: boolean; token: string | null }> {
    const filter = { _id: new Types.ObjectId(accountId), platform: new Types.ObjectId(platformId), deleted: false };
    const update =
      action === 'disable'
        ? { $set: { 'profileShare.enabled': false } }
        : action === 'rotate'
          ? { $set: { 'profileShare.enabled': true }, $inc: { 'profileShare.version': 1 } }
          : { $set: { 'profileShare.enabled': true } };
    const result = await this.model.updateOne(filter, update);
    if (!result.matchedCount) throw new NotFoundException('الحساب غير موجود');
    return this.state(platformId, accountId);
  }

  async resolve(platformId: string, token: string): Promise<PlatformAccountDocument | null> {
    const parsed = readProfileToken(token);
    if (!parsed) return null;
    const account = await this.model.findOne({
      _id: new Types.ObjectId(parsed.accountId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });
    const share = account?.profileShare;
    if (!account || !share?.enabled) return null;
    if (account.status !== PlatformAccountStatus.ACTIVE) return null;
    return verifyProfileToken(token, share.version, shareSecret()) ? account : null;
  }

  private async find(platformId: string, accountId: string): Promise<PlatformAccountDocument> {
    const account = await this.model.findOne({
      _id: new Types.ObjectId(accountId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });
    if (!account) throw new NotFoundException('الحساب غير موجود');
    return account;
  }
}
