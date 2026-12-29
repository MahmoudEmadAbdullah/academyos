import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

export interface UpdatedAvatar {
  user: UserDocument;
  previous: string | null;
}

@Injectable()
export class UpdateUserAvatarService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(userId: string, avatar: string): Promise<UpdatedAvatar> {
    const before = await this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId), deleted: false },
      { $set: { avatar } },
      { new: false },
    );
    if (!before) throw new NotFoundException('المستخدم غير موجود');

    const user = await this.userModel.findById(before._id);
    if (!user) throw new NotFoundException('المستخدم غير موجود');

    return {
      user,
      previous:
        before.avatar && before.avatar !== avatar ? before.avatar : null,
    };
  }
}
