import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';

@Injectable()
export class SetUserInternalService {
  constructor(@InjectModel(User.name) private readonly model: Model<UserDocument>) {}

  async execute(userId: string, internal: boolean): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) throw new NotFoundException('المستخدم غير موجود');
    const result = await this.model.updateOne({ _id: userId, deleted: { $ne: true } }, { $set: { internal: Boolean(internal) } });
    if (!result.matchedCount) throw new NotFoundException('المستخدم غير موجود');
  }
}
