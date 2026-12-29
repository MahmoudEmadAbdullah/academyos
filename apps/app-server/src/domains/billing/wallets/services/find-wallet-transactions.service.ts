import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { WalletTransaction, WalletTransactionDocument } from '../schemas/wallet-transaction.schema';

export interface WalletTransactionsPage {
  data: WalletTransactionDocument[];
  total: number;
}

@Injectable()
export class FindWalletTransactionsService {
  constructor(@InjectModel(WalletTransaction.name) private readonly model: Model<WalletTransactionDocument>) {}

  async execute(userId: string, page = 1, limit = 20): Promise<WalletTransactionsPage> {
    const filter = { user: new Types.ObjectId(userId) };
    const size = Math.min(Math.max(limit, 1), 100);
    const [data, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((Math.max(page, 1) - 1) * size)
        .limit(size)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { data, total };
  }
}
