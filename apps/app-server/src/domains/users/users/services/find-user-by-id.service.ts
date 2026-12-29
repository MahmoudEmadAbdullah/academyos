import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class FindUserByIdService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(
    userId: string | Types.ObjectId,
    options?: { withPassword?: boolean },
  ): Promise<UserDocument | null> {
    const query = resolveIdQuery(String(userId));
    if (!query) return null;

    const find = this.userModel.findOne({ ...query, deleted: false });
    if (options?.withPassword) find.select('+password');
    return find;
  }
}
