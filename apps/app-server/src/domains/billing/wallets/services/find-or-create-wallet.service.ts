import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserWallet, UserWalletDocument } from '../schemas/user-wallet.schema';

@Injectable()
export class FindOrCreateWalletService {
  constructor(@InjectModel(UserWallet.name) private readonly model: Model<UserWalletDocument>) {}

  async execute(userId: string, currency: Types.ObjectId | null = null): Promise<UserWalletDocument> {
    const scope = { user: new Types.ObjectId(userId), currency };
    return this.model.findOneAndUpdate(scope, { $setOnInsert: scope }, { upsert: true, new: true }).exec();
  }
}
