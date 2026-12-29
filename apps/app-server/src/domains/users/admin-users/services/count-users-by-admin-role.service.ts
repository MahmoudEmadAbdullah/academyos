import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User, UserDocument } from '../../users/schemas/user.schema';

@Injectable()
export class CountUsersByAdminRoleService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  execute(roleId: string | Types.ObjectId): Promise<number> {
    return this.userModel.countDocuments({
      adminRole: new Types.ObjectId(String(roleId)),
      deleted: false,
    });
  }
}
