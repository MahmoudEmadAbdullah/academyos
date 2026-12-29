import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { UserWallet, UserWalletDocument } from '../../wallets/schemas/user-wallet.schema';

@Injectable()
export class FindWalletBalancesService {
  constructor(@InjectModel(UserWallet.name) private readonly model: Model<UserWalletDocument>) {}

  async execute(userIds: string[]): Promise<Map<string, number>> {
    const valid = [...new Set(userIds)].filter((id) => Types.ObjectId.isValid(id));
    if (!valid.length) return new Map();

    const rows = await this.model
      .find({ user: { $in: valid.map((id) => new Types.ObjectId(id)) }, currency: null })
      .select('user balanceMinor')
      .lean();

    return new Map(rows.map((row) => [String(row.user), row.balanceMinor ?? 0]));
  }
}
