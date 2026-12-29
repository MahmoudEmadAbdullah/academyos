import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';

@Injectable()
export class ClearAdminRoleFromUsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async execute(roleId: string | Types.ObjectId): Promise<number> {
    const result = await this.userModel.updateMany(
      { adminRole: new Types.ObjectId(String(roleId)) },
      { $set: { adminRole: null } },
    );
    return result.modifiedCount;
  }
}
