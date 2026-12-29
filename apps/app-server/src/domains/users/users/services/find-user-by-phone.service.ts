import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class FindUserByPhoneService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(
    phone: string,
    options?: { withPassword?: boolean },
  ): Promise<UserDocument | null> {
    const query = this.userModel.findOne({ phone, deleted: false });
    if (options?.withPassword) query.select('+password');
    return query;
  }
}
