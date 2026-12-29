import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Account, AccountDocument } from '../schemas/account.schema';

@Injectable()
export class FindAccountByIdService {
  constructor(
    @InjectModel(Account.name) private readonly model: Model<AccountDocument>,
  ) {}

  async execute(id: string): Promise<AccountDocument> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('الحساب غير موجود');

    const account = await this.model.findOne({ _id: new Types.ObjectId(id), deleted: false });
    if (!account) throw new NotFoundException('الحساب غير موجود');

    return account;
  }
}
