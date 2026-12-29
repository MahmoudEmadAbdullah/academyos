import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../schemas/user.schema';

@Injectable()
export class UpdateUserPasswordService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(userId: string, hashedPassword: string): Promise<UserDocument> {
    const updated = await this.userModel.findOneAndUpdate(
      { _id: new Types.ObjectId(userId), deleted: false },
      { $set: { password: hashedPassword } },
      { new: true },
    );

    if (!updated) throw new NotFoundException('المستخدم غير موجود');
    return updated;
  }
}
