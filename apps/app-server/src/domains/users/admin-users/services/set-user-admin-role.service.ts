import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';

@Injectable()
export class SetUserAdminRoleService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(userId: string, roleId: string | null): Promise<UserDocument> {
    const updated = await this.userModel
      .findOneAndUpdate(
        { _id: new Types.ObjectId(userId), deleted: false },
        { $set: { adminRole: roleId ? new Types.ObjectId(roleId) : null } },
        { new: true },
      )
      .populate('adminRole');

    if (!updated) throw new NotFoundException('المستخدم غير موجود');
    return updated;
  }
}
