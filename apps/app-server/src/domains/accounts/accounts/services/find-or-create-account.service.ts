import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account, AccountDocument } from '../schemas/account.schema';

@Injectable()
export class FindOrCreateAccountService {
  constructor(
    @InjectModel(Account.name) private readonly model: Model<AccountDocument>,
  ) {}

  async byEmail(email: string, fullname?: string): Promise<AccountDocument> {
    const normalized = email.trim().toLowerCase();

    const account = await this.model.findOneAndUpdate(
      { email: normalized, deleted: false },
      {
        $setOnInsert: {
          email: normalized,
          fullname: fullname?.trim() || normalized.split('@')[0],
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    return account;
  }
}
