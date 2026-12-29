import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class FindUserByEmailService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(
    email: string,
    options?: { withPassword?: boolean },
  ): Promise<UserDocument | null> {
    const query = this.userModel.findOne({ email, deleted: false });
    if (options?.withPassword) query.select('+password');
    return query;
  }
}
