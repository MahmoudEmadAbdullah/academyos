import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';

@Injectable()
export class FindPlatformAccountService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
  ) {}

  byId(platformId: string, id: string): Promise<PlatformAccountDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);

    return this.model.findOne({
      _id: new Types.ObjectId(id),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    });
  }

  byAccount(platformId: string, accountId: string): Promise<PlatformAccountDocument | null> {
    return this.model.findOne({
      platform: new Types.ObjectId(platformId),
      account: new Types.ObjectId(accountId),
      deleted: false,
    });
  }

  byIdForAccount(id: string, accountId: string): Promise<PlatformAccountDocument | null> {
    if (!Types.ObjectId.isValid(id)) return Promise.resolve(null);

    return this.model.findOne({
      _id: new Types.ObjectId(id),
      account: new Types.ObjectId(accountId),
      deleted: false,
    });
  }
}
